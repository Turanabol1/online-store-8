# Практична робота № 8

**Тема:** Моделювання зв'язків між сутностями та керування міграціями

**Виконав:** Дурицький М.М., група КН-43

**Варіант:** 6 — будівельні матеріали

## Мета роботи

- опанувати моделювання реляційних зв'язків `One-to-Many` / `Many-to-One` та `Many-to-Many` у TypeORM;
- налаштувати каскадні операції збереження через `cascade: true`;
- відмовитися від автоматичної синхронізації схеми та перейти на версіонування через міграції TypeORM CLI;
- навчитися генерувати, застосовувати й відкочувати міграції;
- реалізувати фільтрацію пов'язаних даних через `QueryBuilder` з `innerJoinAndSelect`.

## Середовище

- Windows 11, PowerShell
- Node.js v22.23.3, npm
- NestJS 12 (ESM)
- TypeORM 1.1.3, `@nestjs/typeorm` 12.0.3, драйвер `pg` 8.23.1
- PostgreSQL 16 (`postgres:16-alpine`) у Docker
- Visual Studio Code, REST Client

## Предметна область

Базовою сутністю залишається будівельний матеріал. У роботі до неї додано два довідники:

| Сутність | Роль | Зв'язок |
|---|---|---|
| `BuildingMaterialEntity` | будівельний матеріал (ціна, одиниця виміру, вага) | базова |
| `WarehouseEntity` | склад, на якому зберігається матеріал | `One-to-Many` / `Many-to-One` |
| `StandardEntity` | стандарт якості (ДСТУ, ISO) | `Many-to-Many` |

Один склад містить багато матеріалів, а один матеріал може відповідати багатьом стандартам якості. Проміжна таблиця `material_standards` формується автоматично через `@JoinTable()`.

## Структура проєкту

```text
src/
├── app.module.ts
├── main.ts
├── common/                     # фільтри, інтерсептори, middleware, pipe
├── database/
│   ├── data-source.ts          # конфігурація TypeORM CLI
│   └── migrations/
│       ├── 1796280881398-CreateWarehouseRelation.ts
│       └── 1796280980873-AddStandardsRelation.ts
├── materials/
│   ├── dto/
│   ├── entities/building-material.entity.ts
│   ├── materials.controller.ts
│   ├── materials.module.ts
│   └── materials.service.ts
├── standards/                  # довідник стандартів (M:N)
├── warehouses/                 # довідник складів (1:M)
└── shared/
```

## Рівень 1. Базовий

### 1.1. Конфігурація Data Source та TypeORM CLI

Створено `src/database/data-source.ts` — окреме джерело даних, яке використовує CLI TypeORM. Воно містить ті самі параметри підключення, що й застосунок, але працює зі скомпільованими файлами `dist/`.

```ts
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { BuildingMaterialEntity } from '../materials/entities/building-material.entity.js';
import { StandardEntity } from '../standards/entities/standard.entity.js';
import { WarehouseEntity } from '../warehouses/entities/warehouse.entity.js';

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'nest_user',
  password: process.env.DB_PASSWORD ?? 'nest_password',
  database: process.env.DB_NAME ?? 'store_db',
  entities: [BuildingMaterialEntity, WarehouseEntity, StandardEntity],
  migrations: ['dist/database/migrations/*.js'],
  synchronize: false,
  logging: ['schema', 'error', 'warn'],
});
```

У `package.json` додано команди для керування міграціями:

```json
{
  "scripts": {
    "typeorm": "typeorm -d dist/database/data-source.js",
    "migration:generate": "npm run build && typeorm -d dist/database/data-source.js migration:generate",
    "migration:run": "npm run build && typeorm -d dist/database/data-source.js migration:run",
    "migration:revert": "npm run build && typeorm -d dist/database/data-source.js migration:revert"
  }
}
```

Автоматичну синхронізацію вимкнено в `app.module.ts`:

```ts
TypeOrmModule.forRoot({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'nest_user',
  password: process.env.DB_PASSWORD ?? 'nest_password',
  database: process.env.DB_NAME ?? 'store_db',
  autoLoadEntities: true,
  synchronize: false, // схема керується виключно міграціями
  logging: ['schema', 'error', 'warn'],
}),
```

### 1.2. Зв'язок One-to-Many / Many-to-One

Батьківська сутність `WarehouseEntity` описує склад і має колекцію матеріалів:

```ts
@Entity('warehouses')
export class WarehouseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 200 })
  address: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  // Один склад містить багато будівельних матеріалів
  @OneToMany(() => BuildingMaterialEntity, (material) => material.warehouse)
  materials: BuildingMaterialEntity[];
}
```

У базовій сутності `BuildingMaterialEntity` зв'язок описано з боку «багато»:

```ts
// Багато матеріалів можуть зберігатися на одному складі
@ManyToOne(() => WarehouseEntity, (warehouse) => warehouse.materials, {
  onDelete: 'SET NULL',
  nullable: true,
})
@JoinColumn({ name: 'warehouse_id' })
warehouse: WarehouseEntity | null;
```

`onDelete: 'SET NULL'` означає, що після видалення складу матеріали не зникають — у них просто очищується зовнішній ключ. Колонка `warehouse_id` nullable, тому це коректно.

### 1.3. Міграція схеми та завантаження зв'язаних даних

Першу міграцію згенеровано командою:

```bash
npm run migration:generate -- src/database/migrations/CreateWarehouseRelation
```

Вона створює таблиці `warehouses` і `materials`, enum одиниць виміру та зовнішній ключ:

```sql
CREATE TABLE "warehouses" (...);
CREATE TYPE "public"."materials_unitofmeasure_enum" AS ENUM('kg', 'm2', 'm3');
CREATE TABLE "materials" (..., "warehouse_id" uuid, ...);
ALTER TABLE "materials"
  ADD CONSTRAINT "FK_ce745ed6274ad11f5f9c6a6bdb6"
  FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id")
  ON DELETE SET NULL ON UPDATE NO ACTION;
```

Застосування міграцій та стан схеми:

![Застосування міграцій](screenshots/p8_01_migrations_run.jpg)

Ендпоінт `GET /materials/:id` завантажує матеріал разом зі складом і стандартами завдяки параметру `relations`:

```ts
async findOne(id: string): Promise<BuildingMaterialEntity> {
  const item = await this.repository.findOne({
    where: { id },
    relations: { warehouse: true, standards: true },
  });
  if (!item) {
    throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
  }
  return item;
}
```

Відповідь містить вкладений об'єкт складу та масив стандартів. Зворотний бік зв'язку перевірено через `GET /warehouses` — у кожного складу завантажено масив `materials`.

![Завантаження зв'язаних даних](screenshots/p8_02_relations.jpg)

## Рівень 2. Середній

### 2.1. Зв'язок Many-to-Many та каскадне збереження

Довідник стандартів `StandardEntity` містить код, назву та опис. З боку матеріалу зв'язок оголошено так:

```ts
// Один матеріал може відповідати багатьом стандартам якості (ДСТУ)
@ManyToMany(() => StandardEntity, (standard) => standard.materials, {
  cascade: true,
})
@JoinTable({
  name: 'material_standards',
  joinColumn: { name: 'material_id', referencedColumnName: 'id' },
  inverseJoinColumn: { name: 'standard_id', referencedColumnName: 'id' },
})
standards: StandardEntity[];
```

`@JoinTable()` створює проміжну таблицю `material_standards` з двома зовнішніми ключами та складеним первинним ключем `(material_id, standard_id)`. Прапорець `cascade: true` дозволяє зберегти новий стандарт разом із матеріалом, не виконуючи окремий `POST /standards`.

Приклад запиту, у якому стандарт створюється каскадно:

```json
{
  "title": "Гіпсокартон 12.5 мм",
  "price": 150,
  "unitOfMeasure": "m2",
  "weightPerUnitKg": 8.5,
  "isHeavyCargo": false,
  "warehouseId": "35bdcd0d-2029-44dc-be97-8d6cc7032d2d",
  "standards": [
    {
      "code": "DSTU-B-V-2-7-32:2011",
      "title": "ДСТУ Б В.2.7-32:2011. Гіпсокартонні листи",
      "description": "Створено каскадно через cascade: true"
    }
  ]
}
```

Після `POST /materials` у відповіді вже присутній стандарт зі згенерованим UUID, а `GET /standards` показує його в довіднику.

![Каскадне збереження Many-to-Many](screenshots/p8_03_mn_cascade.jpg)

### 2.2. Керування життєвим циклом міграцій

Другу міграцію згенеровано після додавання `StandardEntity`:

```bash
npm run migration:generate -- src/database/migrations/AddStandardsRelation
```

Вона створює `standards`, `material_standards`, індекси та каскадні зовнішні ключі:

```sql
CREATE TABLE "standards" (...);
CREATE TABLE "material_standards" (
  "material_id" uuid NOT NULL,
  "standard_id" uuid NOT NULL,
  CONSTRAINT "PK_e07286d03c3fd25ce31e4d0620f"
    PRIMARY KEY ("material_id", "standard_id")
);
ALTER TABLE "material_standards"
  ADD CONSTRAINT "FK_0088bf3e183c352025bfb40b7d3"
  FOREIGN KEY ("material_id") REFERENCES "materials"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "material_standards"
  ADD CONSTRAINT "FK_87850cca26e8ca1f73f4e4aa587"
  FOREIGN KEY ("standard_id") REFERENCES "standards"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
```

Відкат виконується командою `npm run migration:revert`. TypeORM знаходить останню застосовану міграцію в таблиці `migrations`, викликає її метод `down()` і видаляє запис з історії. Після відкату в базі залишилися лише `materials`, `warehouses` і службова `migrations`; повторний `migration:run` відновив схему.

![Відкат і повторне застосування міграції](screenshots/p8_04_revert.jpg)

Фактична структура таблиць у PostgreSQL:

![Схема бази даних у psql](screenshots/p8_06_schema.jpg)

### 2.3. Фільтрація через QueryBuilder

Для пошуку матеріалів за кодом або назвою стандарту реалізовано метод `findAll(standard?: string)`. Якщо параметр передано, використовується `createQueryBuilder` з `innerJoinAndSelect` і параметризованим `where()`:

```ts
async findAll(standard?: string): Promise<BuildingMaterialEntity[]> {
  if (standard) {
    return this.repository
      .createQueryBuilder('material')
      .leftJoinAndSelect('material.warehouse', 'warehouse')
      .innerJoinAndSelect('material.standards', 'standard')
      .where(
        'standard.code ILIKE :search OR standard.title ILIKE :search',
        { search: `%${standard}%` },
      )
      .orderBy('material.createdAt', 'DESC')
      .getMany();
  }

  return this.repository.find({
    relations: { warehouse: true, standards: true },
    order: { createdAt: 'DESC' },
  });
}
```

Контролер приймає query-параметр:

```ts
@Get()
findAll(@Query('standard') standard?: string) {
  return this.materialsService.findAll(standard);
}
```

Запит `GET /materials?standard=ДСТУ` повертає 4 матеріали з 5. «Цегла керамічна» не потрапляє у вибірку, бо пов'язана лише зі стандартом `ISO-9001:2015`.

![Фільтрація через QueryBuilder](screenshots/p8_05_filter.jpg)

## Схема бази даних

```mermaid
erDiagram
    warehouses ||--o{ materials : "містить"
    materials }o--o{ standards : "відповідає"

    warehouses {
        uuid id PK
        varchar name
        varchar address
        boolean isActive
        timestamptz createdAt
        timestamptz updatedAt
    }

    materials {
        uuid id PK
        varchar title
        varchar slug UK
        decimal price
        enum unitOfMeasure
        decimal weightPerUnitKg
        boolean isHeavyCargo
        uuid warehouse_id FK
        timestamptz createdAt
        timestamptz updatedAt
    }

    standards {
        uuid id PK
        varchar code UK
        varchar title
        varchar description
        timestamptz createdAt
        timestamptz updatedAt
    }

    material_standards {
        uuid material_id PK,FK
        uuid standard_id PK,FK
    }
```

## Інструкція запуску

```bash
# 1. Підняти PostgreSQL 16 у Docker
docker compose up -d

# 2. Встановити залежності
npm install

# 3. Застосувати міграції
npm run migration:run

# 4. Запустити застосунок
npm run start:dev
```

Сервіс доступний за адресою `http://localhost:3000`. Готові сценарії запитів містяться у файлі `requests.http`.

## Результати перевірки

| Крок | Команда / запит | Результат |
|---|---|---|
| Застосування міграцій | `npm run migration:run` | Застосовано 2 міграції, створено 4 таблиці та 3 зовнішні ключі |
| Відкат міграції | `npm run migration:revert` | Видалено `standards` і `material_standards`, залишилося 3 таблиці |
| Повторне застосування | `npm run migration:run` | Схему відновлено, міграція знову в історії |
| Створення складу | `POST /warehouses` | `201 Created`, згенеровано UUID |
| Створення стандарту | `POST /standards` | `201 Created` |
| Створення матеріалу зі зв'язками | `POST /materials` | `201 Created`, збережено `warehouse_id` і записи в `material_standards` |
| Каскадне створення стандарту | `POST /materials` з новим `standards[]` | `201 Created`, стандарт з'явився в довіднику без окремого запиту |
| Вибірка зі зв'язками | `GET /materials/:id` | `200 OK`, вкладені `warehouse` і `standards` |
| Зворотний бік 1:M | `GET /warehouses` | `200 OK`, у кожного складу масив `materials` |
| Фільтрація | `GET /materials?standard=ДСТУ` | `200 OK`, 4 записи з 5 |
| Некоректний UUID | `GET /materials/123` | `400 Bad Request` (`ParseUUIDPipe`) |

## Контрольні питання

**1. Чим відрізняються реляційні зв'язки One-to-Many, Many-to-One, Many-to-Many та One-to-One?**

`One-to-Many` і `Many-to-One` — це два боки одного й того самого зв'язку: один склад містить багато матеріалів, а кожен матеріал належить одному складу. Зовнішній ключ розміщується на боці «багато». `Many-to-Many` означає, що багато записів однієї таблиці пов'язані з багатьма записами іншої (матеріал ↔ стандарти); у реляційній моделі він реалізується окремою проміжною таблицею. `One-to-One` — кожному запису відповідає не більше одного запису іншої таблиці; зовнішній ключ розміщується на одному боці та має обмеження `UNIQUE`.

**2. Для чого призначений декоратор `@JoinColumn()` та на якому боці зв'язку він повинен розташовуватися?**

`@JoinColumn()` позначає володіючий бік зв'язку та задає назву колонки зовнішнього ключа. Він розташовується на боці, який містить зовнішній ключ: для `ManyToOne` — на боці «багато», для `OneToOne` — на боці, де фізично зберігається `id` іншої сутності. На зворотному боці (`OneToMany`, зворотний `OneToOne`) декоратор не потрібен.

**3. Чому декоратор `@JoinTable()` потрібен для зв'язку Many-to-Many та які стовпці формуються в проміжній таблиці?**

У реляційній базі зв'язок «багато-до-багатьох» не можна зберегти одним зовнішнім ключем, тому потрібна проміжна таблиця. `@JoinTable()` вказує TypeORM, що саме цей бік володіє зв'язком, і описує назву таблиці та колонок. У нашому випадку створюється `material_standards` з колонками `material_id` і `standard_id`, складеним первинним ключем `(material_id, standard_id)`, індексами та зовнішніми ключами на `materials` і `standards`.

**4. У чому полягає призначення опції `cascade: true` в декораторах зв'язків TypeORM? Які ризики вона може спричинити?**

`cascade: true` означає, що операції збереження базової сутності автоматично застосовуються до пов'язаних сутностей: TypeORM сам виконає `INSERT` для нових записів і `UPDATE` для змінених. Це зручно для створення матеріалу разом із новим стандартом. Ризики: випадкова зміна або дублювання довідкових даних, неочікувані `INSERT` при оновленні, а для `cascade: remove` — каскадне видалення пов'язаних записів. Тому каскад варто вмикати лише на одному боці та обережно для спільних довідників.

**5. Чим відрізняється поведінка `onDelete: 'CASCADE'` від `onDelete: 'SET NULL'` при видаленні батьківського запису?**

`CASCADE` видаляє дочірні записи разом із батьківським. `SET NULL` залишає дочірні записи, але встановлює їхній зовнішній ключ у `NULL`; колонка при цьому обов'язково має бути nullable. У роботі `materials.warehouse_id` використовує `SET NULL`, щоб матеріали не зникали після видалення складу, а проміжна таблиця `material_standards` — `CASCADE`, бо записи зв'язку без матеріалу або стандарту не мають сенсу.

**6. Чому опцію `synchronize: true` заборонено використовувати на production-серверах? Які задачі вирішують файли міграцій?**

`synchronize: true` автоматично приводить схему бази до поточного стану сутностей. TypeORM може видалити колонку чи таблицю разом із даними, не питаючи підтвердження; зміни не мають історії, їх неможливо переглянути, відкотити або відтворити на іншому середовищі. У кількох екземплярах застосунку синхронізація може виконуватися одночасно й конфліктувати. Міграції — це версійовані файли з методами `up()` і `down()`, які застосовуються послідовно, зберігаються в таблиці `migrations`, код-рев'юяться та гарантують однакову схему в усіх середовищах.

**7. Як влаштований механізм відкату міграції за допомогою команди `migration:revert`?**

TypeORM читає таблицю `migrations`, знаходить останню застосовану міграцію та викликає її метод `down()` у транзакції. Після успішного виконання запис про міграцію видаляється з таблиці, тому наступний `revert` відкотить попередню. Якщо `down()` завершується помилкою, транзакція відкочується і схема залишається незмінною.

**8. У яких ситуаціях використання QueryBuilder є більш доцільним, ніж стандартні методи `find()` репозиторію?**

`QueryBuilder` потрібен для складних запитів: фільтрації за полями зв'язаних таблиць, явних `JOIN`, агрегацій (`COUNT`, `SUM`, `GROUP BY`), підзапитів, обмеження вибірки колонок, блокувань (`FOR UPDATE`), складного сортування та сирих SQL-виразів. `find()` зручний для простих CRUD-операцій і завантаження зв'язків за `relations`, але не дає повного контролю над SQL.

**9. Що таке ACID-властивості транзакцій? Як метод `DataSource.transaction()` гарантує неподільність виконання операцій?**

ACID — це чотири властивості транзакцій: `Atomicity` (усі операції виконуються повністю або не виконуються зовсім), `Consistency` (база переходить з одного коректного стану в інший), `Isolation` (паралельні транзакції не бачать незафіксованих змін одна одної), `Durability` (після `COMMIT` зміни зберігаються навіть при збої). `DataSource.transaction()` відкриває транзакцію, передає в callback `EntityManager` і виконує всі операції через одне з'єднання. Якщо callback завершується без помилки, виконується `COMMIT`; якщо виникає виняток — `ROLLBACK`, і жодна зміна не потрапляє в базу.

## Висновок

У ході роботи схему бази даних переведено з автоматичної синхронізації на керовані міграції TypeORM CLI. Описано зв'язок `One-to-Many` між складами та матеріалами й `Many-to-Many` між матеріалами та стандартами якості. Продемонстровано генерацію, застосування та відкат міграцій, каскадне збереження пов'язаних сутностей, завантаження зв'язків через `relations` і фільтрацію через `QueryBuilder` з `innerJoinAndSelect`. Отримані результати підтверджують, що міграції забезпечують відтворювану структуру бази, а явне керування зв'язками дає контроль над цілісністю даних.
