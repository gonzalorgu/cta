import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Maintenance } from "../Maintenance/maintenance.entity/maintenance.entity";
import { MaintenanceService } from "./maintenance.service";
import { MaintenanceController } from "./maintenance.controller";

@Module({
  imports: [TypeOrmModule.forFeature([Maintenance])],
  providers: [MaintenanceService],
  controllers: [MaintenanceController],
  exports: [MaintenanceService],
})
export class MaintenanceModule {}
