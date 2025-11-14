import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Maintenance } from "../Maintenance/maintenance.entity/maintenance.entity";
import { Repository } from "typeorm";
import { CreateMaintenanceDto } from "./dto/create-maintenance.dto";

@Injectable()
export class MaintenanceService {
  constructor(
    @InjectRepository(Maintenance)
    private maintenanceRepository: Repository<Maintenance>,
  ) {}

  async createMaintenance(
    userId: number,
    createMaintenanceDto: CreateMaintenanceDto,
  ): Promise<Maintenance> {
    const newMaintenance = this.maintenanceRepository.create({
      ...createMaintenanceDto,
      userId,
      estado: createMaintenanceDto.estado || "pendiente",
    });

    return await this.maintenanceRepository.save(newMaintenance);
  }

  async getAllMaintenance(): Promise<Maintenance[]> {
    return await this.maintenanceRepository.find({
      order: { createdAt: "DESC" },
    });
  }

  async getMaintenanceByDressId(dressId: string): Promise<Maintenance[]> {
    return await this.maintenanceRepository.find({
      where: { dressId },
      order: { createdAt: "DESC" },
    });
  }

  async updateMaintenanceStatus(
    id: string,
    estado: "pendiente" | "en_proceso" | "completado" | "cancelado",
  ): Promise<Maintenance> {
    await this.maintenanceRepository.update(id, { estado });

    const maintenance = await this.maintenanceRepository.findOne({
      where: { id },
    });

    if (!maintenance) {
      throw new NotFoundException(`Mantenimiento con ID ${id} no encontrado`);
    }

    return maintenance;
  }

  async deleteMaintenance(id: string): Promise<void> {
    await this.maintenanceRepository.delete(id);
  }
}
