import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Rental } from "../rental/entities/rental.entity";
import { User } from "../auth/entities/user.entity";
import { DressService } from "../dress/dress.service";

interface CreateRentalData {
  dressId: string;
  dressNombre: string;
  foto?: string;
  desde: string;
  hasta: string;
  precioAlquiler: number;
  talla?: string;
  color?: string;
  estado?: "activo" | "pasado" | "cancelado" | "pendiente";
  clienteNombre?: string;
  clienteEmail?: string;
}

@Injectable()
export class RentalService {
  constructor(
    @InjectRepository(Rental)
    private rentalRepository: Repository<Rental>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private dressService: DressService,
  ) {}

  async getMyRentals(userId: number): Promise<Rental[]> {
    console.log("📍 getMyRentals - userId:", userId);
    const rentals = await this.rentalRepository.find({
      where: { user: { id: userId } },
      relations: ["user"],
      order: { desde: "DESC" },
    });

    console.log("✅ Rentals encontrados:", rentals.length);
    return rentals;
  }

  async getActiveRentals(userId: number): Promise<Rental[]> {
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

  async getPastRentals(userId: number): Promise<Rental[]> {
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

  async getPendingRentals(userId: number): Promise<Rental[]> {
    console.log("📍 getPendingRentals - userId:", userId);

    return this.rentalRepository
      .createQueryBuilder("rental")
      .leftJoinAndSelect("rental.user", "user")
      .where("rental.userId = :userId", { userId })
      .andWhere("rental.estado = :estado", { estado: "pendiente" })
      .orderBy("rental.desde", "DESC")
      .getMany();
  }

  async getRentalById(id: string, userId: number): Promise<Rental> {
    console.log("📍 getRentalById - id:", id, "userId:", userId);

    const rental = await this.rentalRepository.findOne({
      where: { id, user: { id: userId } },
      relations: ["user"],
    });

    if (!rental) {
      throw new NotFoundException("Alquiler no encontrado");
    }

    console.log("✅ Rental encontrado:", rental.id);
    return rental;
  }

  async createRental(
    userId: number,
    rentalData: CreateRentalData,
  ): Promise<Rental> {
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
      throw new BadRequestException(
        `Vestido "${dress.name}" no disponible. Stock: ${dress.quantity}`,
      );
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException("Usuario no encontrado");
    }

    const rental = new Rental();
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
      throw new NotFoundException("Error al crear el alquiler");
    }

    console.log("✅ Rental guardado:", rentalWithUser.id);
    return rentalWithUser;
  }

  async createPaymentPending(
    userId: number,
    rentalData: CreateRentalData,
  ): Promise<Rental> {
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
      throw new BadRequestException(
        `Vestido "${dress.name}" no disponible. Stock: ${dress.quantity}`,
      );
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException("Usuario no encontrado");
    }

    const rental = new Rental();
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
      throw new NotFoundException("Error al crear el alquiler");
    }

    console.log("✅ Rental guardado con estado:", rentalWithUser.estado);
    return rentalWithUser;
  }

  async updateRental(
    id: string,
    userId: number,
    updates: Partial<Rental>,
    isAdmin: boolean = false,
  ): Promise<Rental> {
    console.log(
      "📍 updateRental - id:",
      id,
      "userId:",
      userId,
      "isAdmin:",
      isAdmin,
    );
    console.log("📋 updates:", JSON.stringify(updates, null, 2));

    // ✅ TIPO CORRECTO: Rental | null
    let rental: Rental | null = null;

    if (isAdmin) {
      rental = await this.rentalRepository.findOne({
        where: { id },
        relations: ["user"],
      });
      if (!rental) {
        throw new NotFoundException("Alquiler no encontrado");
      }
      console.log("✅ ADMIN - Alquiler encontrado sin restricción de usuario");
    } else {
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
      throw new NotFoundException("Error al actualizar el alquiler");
    }

    console.log("✅ Rental actualizado:", rentalWithUser.id);
    return rentalWithUser;
  }

  async cancelRental(
    id: string,
    userId: number,
    isAdmin: boolean = false,
  ): Promise<{ message: string }> {
    console.log(
      "📍 cancelRental - id:",
      id,
      "userId:",
      userId,
      "isAdmin:",
      isAdmin,
    );

    // ✅ TIPO CORRECTO: Rental | null
    let rental: Rental | null = null;

    if (isAdmin) {
      rental = await this.rentalRepository.findOne({
        where: { id },
        relations: ["user"],
      });
    } else {
      rental = await this.getRentalById(id, userId);
    }

    if (!rental) {
      throw new NotFoundException("Alquiler no encontrado");
    }

    console.log("🔄 CANCELACIÓN - Devolviendo stock");
    await this.dressService.increaseStock(+rental.dressId, 1);

    await this.rentalRepository.remove(rental);

    console.log("✅ Alquiler eliminado:", id);

    return { message: "Alquiler eliminado exitosamente" };
  }

  async getAllRentalsAdmin(): Promise<Rental[]> {
    console.log("📍 getAllRentalsAdmin - Obteniendo TODOS los alquileres");

    const rentals = await this.rentalRepository.find({
      relations: ["user"],
      order: { desde: "DESC" },
    });

    console.log("✅ Total de alquileres en BD:", rentals.length);
    console.log(
      "📊 Estados:",
      rentals.map((r) => ({
        id: r.id,
        estado: r.estado,
        usuario: r.user?.email,
      })),
    );

    return rentals;
  }
}