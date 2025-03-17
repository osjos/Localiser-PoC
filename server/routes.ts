import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
  setupAuth(app);

  // Store routes
  app.get("/api/stores", async (_req, res) => {
    const stores = await storage.getStores();
    res.json(stores);
  });

  app.post("/api/stores", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    const store = await storage.createStore(req.body);
    res.status(201).json(store);
  });

  app.put("/api/stores/:id", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    const store = await storage.updateStore(parseInt(req.params.id), req.body);
    res.json(store);
  });

  app.delete("/api/stores/:id", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    await storage.deleteStore(parseInt(req.params.id));
    res.sendStatus(204);
  });

  // Product routes
  app.get("/api/products", async (_req, res) => {
    const products = await storage.getProducts();
    res.json(products);
  });

  app.post("/api/products", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    const product = await storage.createProduct(req.body);
    res.status(201).json(product);
  });

  app.put("/api/products/:id", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    const product = await storage.updateProduct(parseInt(req.params.id), req.body);
    res.json(product);
  });

  app.delete("/api/products/:id", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    await storage.deleteProduct(parseInt(req.params.id));
    res.sendStatus(204);
  });

  // Inventory routes
  app.get("/api/inventory/:storeId", async (req, res) => {
    const inventory = await storage.getInventory(parseInt(req.params.storeId));
    res.json(inventory);
  });

  app.post("/api/inventory", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    const inventory = await storage.createInventory(req.body);
    res.status(201).json(inventory);
  });

  app.put("/api/inventory/:id", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    const inventory = await storage.updateInventory(parseInt(req.params.id), req.body);
    res.json(inventory);
  });

  const httpServer = createServer(app);
  return httpServer;
}
