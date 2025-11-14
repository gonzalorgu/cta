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
exports.RentalService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const rental_entity_1 = require("../rental/entities/rental.entity");
const user_entity_1 = require("../auth/entities/user.entity");
const dress_service_1 = require("../dress/dress.service");
let RentalService = class RentalService {
    rentalRepository;
    userRepository;
    dressService;
    constructor(rentalRepository, userRepository, dressService) {
        this.rentalRepository = rentalRepository;
        this.userRepository = userRepository;
        this.dressService = dressService;
    }
    async getMyRentals(userId) {
        console.log("📍 getMyRentals - userId:", userId);
        const rentals = await this.rentalRepository.find({
            where: { user: { id: userId } },
            relations: ["user"],
            order: { desde: "DESC" },
        });
        console.log("✅ Rentals encontrados:", rentals.length);
        return rentals;
    }
    async getActiveRentals(userId) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        console.log("📍 getActiveRentals - userId:", userId, "today:", today);
        return this.rentalRepository
            .createQueryBuilder("rental")
            .leftJoinAndSelect("rental.user", "user")
            .where("rental.userId = :userId", { userId })
            .andWhere("rental.hasta >= :today", { today })
            .orderBy("rental.desde", "DESC")
            .getMany();
    }
    async getPastRentals(userId) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        console.log("📍 getPastRentals - userId:", userId, "today:", today);
        return this.rentalRepository
            .createQueryBuilder("rental")
            .leftJoinAndSelect("rental.user", "user")
            .where("rental.userId = :userId", { userId })
            .andWhere("rental.hasta < :today", { today })
            .orderBy("rental.desde", "DESC")
            .getMany();
    }
    async getPendingRentals(userId) {
        console.log("📍 getPendingRentals - userId:", userId);
        return this.rentalRepository
            .createQueryBuilder("rental")
            .leftJoinAndSelect("rental.user", "user")
            .where("rental.userId = :userId", { userId })
            .andWhere("rental.estado = :estado", { estado: "pendiente" })
            .orderBy("rental.desde", "DESC")
            .getMany();
    }
    async getRentalById(id, userId) {
        console.log("📍 getRentalById - id:", id, "userId:", userId);
        const rental = await this.rentalRepository.findOne({
            where: { id, user: { id: userId } },
            relations: ["user"],
        });
        if (!rental) {
            throw new common_1.NotFoundException("Alquiler no encontrado");
        }
        console.log("✅ Rental encontrado:", rental.id);
        return rental;
    }
    async createRental(userId, rentalData) {
        console.log("📍 createRental - userId:", userId);
        console.log("📋 rentalData recibida:", JSON.stringify(rentalData, null, 2));
        if (!rentalData) {
            throw new Error("❌ No se recibieron datos");
        }
        if (!rentalData.dressId) {
            throw new Error("❌ dressId es requerido");
        }
        const dress = await this.dressService.findOne(+rentalData.dressId);
        if (!dress.isActive || dress.quantity <= 0) {
            throw new common_1.BadRequestException(`Vestido "${dress.name}" no disponible. Stock: ${dress.quantity}`);
        }
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException("Usuario no encontrado");
        }
        const rental = new rental_entity_1.Rental();
        rental.dressId = rentalData.dressId;
        rental.dressNombre = rentalData.dressNombre;
        rental.foto = rentalData.foto || null;
        rental.desde = new Date(rentalData.desde);
        rental.hasta = new Date(rentalData.hasta);
        rental.precioAlquiler = rentalData.precioAlquiler;
        rental.talla = rentalData.talla || null;
        rental.color = rentalData.color || null;
        rental.estado = rentalData.estado || "activo";
        rental.clienteNombre = rentalData.clienteNombre || null;
        rental.clienteEmail = rentalData.clienteEmail || null;
        rental.user = user;
        console.log("✅ Creando rental:", rental);
        const savedRental = await this.rentalRepository.save(rental);
        await this.dressService.decreaseStock(+rentalData.dressId, 1);
        const rentalWithUser = await this.rentalRepository.findOne({
            where: { id: savedRental.id },
            relations: ["user"],
        });
        if (!rentalWithUser) {
            throw new common_1.NotFoundException("Error al crear el alquiler");
        }
        console.log("✅ Rental guardado:", rentalWithUser.id);
        return rentalWithUser;
    }
    async createPaymentPending(userId, rentalData) {
        console.log("💳 createPaymentPending - userId:", userId);
        console.log("📋 rentalData recibida:", JSON.stringify(rentalData, null, 2));
        if (!rentalData) {
            throw new Error("❌ No se recibieron datos");
        }
        if (!rentalData.dressId) {
            throw new Error("❌ dressId es requerido");
        }
        const dress = await this.dressService.findOne(+rentalData.dressId);
        if (!dress.isActive || dress.quantity <= 0) {
            throw new common_1.BadRequestException(`Vestido "${dress.name}" no disponible. Stock: ${dress.quantity}`);
        }
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException("Usuario no encontrado");
        }
        const rental = new rental_entity_1.Rental();
        rental.dressId = rentalData.dressId;
        rental.dressNombre = rentalData.dressNombre;
        rental.foto = rentalData.foto || null;
        rental.desde = new Date(rentalData.desde);
        rental.hasta = new Date(rentalData.hasta);
        rental.precioAlquiler = rentalData.precioAlquiler;
        rental.talla = rentalData.talla || null;
        rental.color = rentalData.color || null;
        rental.estado = rentalData.estado || "pendiente";
        rental.clienteNombre = rentalData.clienteNombre || user.nombre || "Cliente";
        rental.clienteEmail = rentalData.clienteEmail || user.email;
        rental.user = user;
        console.log("✅ Creando rental con estado:", rental.estado);
        const savedRental = await this.rentalRepository.save(rental);
        await this.dressService.decreaseStock(+rentalData.dressId, 1);
        const rentalWithUser = await this.rentalRepository.findOne({
            where: { id: savedRental.id },
            relations: ["user"],
        });
        if (!rentalWithUser) {
            throw new common_1.NotFoundException("Error al crear el alquiler");
        }
        console.log("✅ Rental guardado con estado:", rentalWithUser.estado);
        return rentalWithUser;
    }
    async updateRental(id, userId, updates, isAdmin = false) {
        console.log("📍 updateRental - id:", id, "userId:", userId, "isAdmin:", isAdmin);
        console.log("📋 updates:", JSON.stringify(updates, null, 2));
        let rental = null;
        if (isAdmin) {
            rental = await this.rentalRepository.findOne({
                where: { id },
                relations: ["user"],
            });
            if (!rental) {
                throw new common_1.NotFoundException("Alquiler no encontrado");
            }
            console.log("✅ ADMIN - Alquiler encontrado sin restricción de usuario");
        }
        else {
            rental = await this.getRentalById(id, userId);
        }
        if (updates.estado === "pasado" && rental.estado !== "pasado") {
            console.log("🔄 DEVOLUCIÓN DETECTADA - Aumentando stock");
            await this.dressService.increaseStock(+rental.dressId, 1);
        }
        Object.assign(rental, updates);
        const updatedRental = await this.rentalRepository.save(rental);
        const rentalWithUser = await this.rentalRepository.findOne({
            where: { id: updatedRental.id },
            relations: ["user"],
        });
        if (!rentalWithUser) {
            throw new common_1.NotFoundException("Error al actualizar el alquiler");
        }
        console.log("✅ Rental actualizado:", rentalWithUser.id);
        return rentalWithUser;
    }
    async cancelRental(id, userId, isAdmin = false) {
        console.log("📍 cancelRental - id:", id, "userId:", userId, "isAdmin:", isAdmin);
        let rental = null;
        if (isAdmin) {
            rental = await this.rentalRepository.findOne({
                where: { id },
                relations: ["user"],
            });
        }
        else {
            rental = await this.getRentalById(id, userId);
        }
        if (!rental) {
            throw new common_1.NotFoundException("Alquiler no encontrado");
        }
        console.log("🔄 CANCELACIÓN - Devolviendo stock");
        await this.dressService.increaseStock(+rental.dressId, 1);
        await this.rentalRepository.remove(rental);
        console.log("✅ Alquiler eliminado:", id);
        return { message: "Alquiler eliminado exitosamente" };
    }
    async getAllRentalsAdmin() {
        console.log("📍 getAllRentalsAdmin - Obteniendo TODOS los alquileres");
        const rentals = await this.rentalRepository.find({
            relations: ["user"],
            order: { desde: "DESC" },
        });
        console.log("✅ Total de alquileres en BD:", rentals.length);
        console.log("📊 Estados:", rentals.map((r) => ({
            id: r.id,
            estado: r.estado,
            usuario: r.user?.email,
        })));
        return rentals;
    }
};
exports.RentalService = RentalService;
exports.RentalService = RentalService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(rental_entity_1.Rental)),
    __param(1, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        dress_service_1.DressService])
], RentalService);
//# sourceMappingURL=rental.service.js.map