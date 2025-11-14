import { Maintenance } from "../Maintenance/maintenance.entity/maintenance.entity";
import { Repository } from "typeorm";
import { CreateMaintenanceDto } from "./dto/create-maintenance.dto";
export declare class MaintenanceService {
    private maintenanceRepository;
    constructor(maintenanceRepository: Repository<Maintenance>);
    createMaintenance(userId: number, createMaintenanceDto: CreateMaintenanceDto): Promise<Maintenance>;
    getAllMaintenance(): Promise<Maintenance[]>;
    getMaintenanceByDressId(dressId: string): Promise<Maintenance[]>;
    updateMaintenanceStatus(id: string, estado: "pendiente" | "en_proceso" | "completado" | "cancelado"): Promise<Maintenance>;
    deleteMaintenance(id: string): Promise<void>;
}
