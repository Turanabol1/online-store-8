import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StandardEntity } from './entities/standard.entity.js';
import { StandardsController } from './standards.controller.js';
import { StandardsService } from './standards.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([StandardEntity])],
  controllers: [StandardsController],
  providers: [StandardsService],
})
export class StandardsModule {}
