"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MaintenanceService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const maintenance_entity_1 = require("../Maintenance/maintenance.entity/maintenance.entity");
const typeorm_2 = require("typeorm");
let MaintenanceService = class MaintenanceService {
    maintenanceRepository;
    constructor(maintenanceRepository) {
        this.maintenanceRepository = maintenanceRepository;
    }
    async createMaintenance(userId, createMaintenanceDto) {
        const newMaintenance = this.maintenanceRepository.create({
            ...createMaintenanceDto,
            userId,
            estado: createMaintenanceDto.estado || "pendiente",
        });
        return await this.maintenanceRepository.save(newMaintenance);
    }
    async getAllMaintenance() {
        return await this.maintenanceRepository.find({
            order: { createdAt: "DESC" },
        });
    }
    async getMaintenanceByDressId(dressId) {
        return await this.maintenanceRepository.find({
            where: { dressId },
            order: { createdAt: "DESC" },
        });
    }
    async updateMaintenanceStatus(id, estado) {
        await this.maintenanceRepository.update(id, { estado });
        const maintenance = await this.maintenanceRepository.findOne({
            where: { id },
        });
        if (!maintenance) {
            throw new common_1.NotFoundException(`Mantenimiento con ID ${id} no encontrado`);
        }
        return maintenance;
    }
    async deleteMaintenance(id) {
        await this.maintenanceRepository.delete(id);
    }
};
exports.MaintenanceService = MaintenanceService;
exports.MaintenanceService = MaintenanceService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(maintenance_entity_1.Maintenance)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], MaintenanceService);
//# sourceMappingURL=maintenance.service.js.map