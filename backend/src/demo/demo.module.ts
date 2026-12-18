import { Module } from '@nestjs/common';
import { DemoResetController } from './demo-reset.controller.js';

@Module({ controllers: [DemoResetController] })
export class DemoModule {}
