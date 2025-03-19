import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import multer from "multer";
import xlsx from "xlsx";
import path from 'path';
import fs from 'fs/promises';

interface ExcelStoreRow {
  Name: string;
  "Street Address": string;
  "Postal Code": string;
  City: string;
  "Phone Number": string;
  "Opening Hours": string;
  Latitude: string;
  Longitude: string;
  "Chain Affiliation"?: string;
}

interface ExcelProductRow {
  Name: string;
  "Article Number": string;
  Description?: string;
  Category?: string;
  "Image URL"?: string;
  Brand?: string;
  Specifications?: string;
}

// Configure multer for Excel uploads with more specific MIME type checks
const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (_req: Express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const validMimeTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel', // .xls
      'application/octet-stream', // Some systems send Excel files as octet-stream
      'application/vnd.oasis.opendocument.spreadsheet' // .ods
    ];

    const isExcel = validMimeTypes.includes(file.mimetype) || 
                    file.originalname.endsWith('.xlsx') || 
                    file.originalname.endsWith('.xls');

    if (isExcel) {
      cb(null, true);
    } else {
      console.error('Invalid file upload attempt:', {
        filename: file.originalname,
        mimetype: file.mimetype
      });
      cb(new Error(`Invalid file type. Expected Excel file, got ${file.mimetype}`));
    }
  },
});

// Configure multer for image uploads
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (_req: Express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  setupAuth(app);

  // Store routes
  app.get("/api/stores", async (_req, res) => {
    const stores = await storage.getStores();
    res.json(stores);
  });

  // Excel upload routes
  app.post("/api/stores/upload", excelUpload.single('file'), async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        console.error('Upload attempted without admin privileges');
        return res.status(403).json({ error: "Admin privileges required" });
      }

      if (!req.file) {
        console.error('Upload attempted without file');
        return res.status(400).json({ error: "No file uploaded" });
      }

      console.log('Processing Excel file upload...', {
        filename: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype
      });

      const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
      if (!workbook.SheetNames.length) {
        throw new Error('Excel file contains no sheets');
      }

      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!worksheet) {
        throw new Error('Could not read worksheet');
      }

      const data = xlsx.utils.sheet_to_json<ExcelStoreRow>(worksheet);
      if (!data.length) {
        throw new Error('No data found in Excel file');
      }

      let imported = 0;
      const errors = [];

      for (const row of data) {
        try {
          if (!row.Name || !row["Street Address"] || !row.City) {
            throw new Error('Missing required fields');
          }

          const store = {
            name: row.Name,
            streetAddress: row["Street Address"],
            postalCode: row["Postal Code"],
            city: row.City,
            phone: row["Phone Number"],
            openingHours: row["Opening Hours"],
            latitude: parseFloat(row.Latitude || '0'),
            longitude: parseFloat(row.Longitude || '0'),
            chainAffiliation: row["Chain Affiliation"] || null,
          };

          await storage.createStore(store);
          imported++;
          console.log(`Imported store: ${store.name}`);
        } catch (error: any) {
          const errorMsg = `Error in row ${imported + 1}: ${error.message}`;
          console.error(errorMsg, row);
          errors.push(errorMsg);
        }
      }

      console.log(`Import completed: ${imported} stores imported, ${errors.length} errors`);
      res.json({ 
        imported, 
        success: true,
        errors: errors.length ? errors : undefined
      });
    } catch (error: any) {
      console.error('Excel processing error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/products/upload", excelUpload.single('file'), async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    if (!req.file) return res.status(400).send("No file uploaded");

    try {
      console.log('Processing product Excel upload:', {
        filename: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype
      });

      const workbook = xlsx.read(req.file.buffer);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = xlsx.utils.sheet_to_json<ExcelProductRow>(worksheet);

      let imported = 0;
      for (const row of data) {
        const product = {
          name: row.Name,
          articleNumber: row["Article Number"],
          description: row.Description || "",
          category: row.Category || "",
          imageUrl: row["Image URL"] || "",
          brand: row.Brand || "",
          specifications: row.Specifications || "",
        };

        await storage.createProduct(product);
        imported++;
      }

      res.json({ imported });
    } catch (error) {
      console.error('Excel upload error:', error);
      res.status(400).send("Failed to process Excel file. Please check the format.");
    }
  });

  // Store logo upload endpoint
  app.post("/api/store/:id/logo", imageUpload.single('file'), async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);
    if (!req.file) return res.status(400).send("No file uploaded");

    try {
      const store = await storage.getStore(parseInt(req.params.id));
      if (!store) return res.status(404).send("Store not found");
      if (!store.chainAffiliation) return res.status(400).send("Store has no chain affiliation");

      // Ensure the directory exists
      const logoDir = path.join(process.cwd(), 'client', 'public', 'logos');
      await fs.mkdir(logoDir, { recursive: true });

      // Generate filename based on chain affiliation
      const filename = `${store.chainAffiliation.toLowerCase().replace(/\s+/g, '-')}.png`;
      const filepath = path.join(logoDir, filename);

      // Write the file
      await fs.writeFile(filepath, req.file.buffer);

      res.json({ success: true, filename });
    } catch (error) {
      console.error('Logo upload error:', error);
      res.status(500).send("Failed to upload logo");
    }
  });

  // Standard CRUD routes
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
    try {
      const storeId = parseInt(req.params.storeId);
      if (isNaN(storeId)) {
        return res.status(400).json({ error: "Invalid store ID" });
      }
      const inventory = await storage.getInventory(storeId);
      res.json(inventory);
    } catch (error) {
      console.error('Error fetching inventory:', error);
      res.status(500).json({ error: "Failed to fetch inventory" });
    }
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

  app.post("/api/inventory/bulk", async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);

    try {
      const updates = req.body.updates;
      const results = [];

      for (const update of updates) {
        const inventory = await storage.createInventory({
          storeId: update.storeId,
          productId: update.productId,
          stockLevel: update.stockLevel || 0,
          status: update.status,
          lastUpdated: new Date(),
        });
        results.push(inventory);
      }

      res.status(201).json(results);
    } catch (error) {
      console.error('Bulk inventory update error:', error);
      res.status(400).send("Failed to update inventory");
    }
  });

  app.get("/api/inventory/product/:productId", async (req, res) => {
    const { productId } = req.params;
    try {
      const stores = await storage.getStores();
      const results = [];

      for (const store of stores) {
        const [inventory] = await storage.getInventoryByProductAndStore(
          parseInt(productId),
          store.id
        );

        results.push({
          store,
          inventory: inventory || {
            storeId: store.id,
            productId: parseInt(productId),
            stockLevel: 0,
            status: "not_in_stock",
            lastUpdated: new Date(),
          },
        });
      }

      res.json(results);
    } catch (error) {
      console.error('Product inventory fetch error:', error);
      res.status(500).send("Failed to fetch inventory");
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}