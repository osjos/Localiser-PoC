import { users, stores, products, inventory } from "@shared/schema";
import type { User, Store, Product, Inventory, InsertUser, InsertStore, InsertProduct, InsertInventory } from "@shared/schema";
import * as session from "express-session";
import { db } from "./db";
import { eq, and } from "drizzle-orm";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Store operations
  getStores(): Promise<Store[]>;
  getStore(id: number): Promise<Store | undefined>;
  createStore(store: InsertStore): Promise<Store>;
  updateStore(id: number, store: Partial<Store>): Promise<Store>;
  deleteStore(id: number): Promise<void>;

  // Product operations
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<Product>): Promise<Product>;
  deleteProduct(id: number): Promise<void>;

  // Inventory operations
  getInventory(storeId: number): Promise<Inventory[]>;
  updateInventory(id: number, inventory: Partial<Inventory>): Promise<Inventory>;
  createInventory(inventory: InsertInventory): Promise<Inventory>;
  getInventoryByProductAndStore(productId: number, storeId: number): Promise<Inventory[]>;

  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    });
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const results = await db.select().from(users).where(eq(users.id, id));
    return results[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const results = await db.select().from(users).where(eq(users.username, username));
    return results[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const results = await db.insert(users).values(insertUser).returning();
    return results[0];
  }

  // Store operations
  async getStores(): Promise<Store[]> {
    return await db.select().from(stores);
  }

  async getStore(id: number): Promise<Store | undefined> {
    const results = await db.select().from(stores).where(eq(stores.id, id));
    return results[0];
  }

  async createStore(store: InsertStore): Promise<Store> {
    const results = await db.insert(stores).values(store).returning();
    return results[0];
  }

  async updateStore(id: number, store: Partial<Store>): Promise<Store> {
    // First get the existing store
    const existingStore = await this.getStore(id);
    if (!existingStore) {
      throw new Error('Store not found');
    }

    // Update with explicit boolean casting
    const [updated] = await db
      .update(stores)
      .set({
        ...existingStore,
        ...store,
        isForProfessionals: store.isForProfessionals === undefined ? 
          existingStore.isForProfessionals : 
          Boolean(store.isForProfessionals)
      })
      .where(eq(stores.id, id))
      .returning();
    return updated;
  }

  async deleteStore(id: number): Promise<void> {
    await db.delete(stores).where(eq(stores.id, id));
  }

  // Product operations
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products);
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const results = await db.select().from(products).where(eq(products.id, id));
    return results[0];
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const results = await db.insert(products).values(product).returning();
    return results[0];
  }

  async updateProduct(id: number, product: Partial<Product>): Promise<Product> {
    const results = await db
      .update(products)
      .set(product)
      .where(eq(products.id, id))
      .returning();
    if (!results[0]) throw new Error("Product not found");
    return results[0];
  }

  async deleteProduct(id: number): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  // Inventory operations
  async getInventory(storeId: number): Promise<Inventory[]> {
    return await db
      .select()
      .from(inventory)
      .where(eq(inventory.storeId, storeId));
  }

  async createInventory(inv: InsertInventory): Promise<Inventory> {
    const results = await db.insert(inventory).values(inv).returning();
    return results[0];
  }

  async updateInventory(id: number, inv: Partial<Inventory>): Promise<Inventory> {
    const results = await db
      .update(inventory)
      .set(inv)
      .where(eq(inventory.id, id))
      .returning();
    if (!results[0]) throw new Error("Inventory not found");
    return results[0];
  }

  async getInventoryByProductAndStore(productId: number, storeId: number): Promise<Inventory[]> {
    return await db
      .select()
      .from(inventory)
      .where(
        and(
          eq(inventory.productId, productId),
          eq(inventory.storeId, storeId)
        )
      );
  }
}

export const storage = new DatabaseStorage();