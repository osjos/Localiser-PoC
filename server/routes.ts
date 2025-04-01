import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import xlsx from "xlsx";
import path from 'path';
import fs from 'fs/promises';
import { upload } from "./upload";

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
  "For Professionals"?: string;
  "Product Categories"?: string;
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

export async function registerRoutes(app: Express): Promise<Server> {
  setupAuth(app);

  app.get("/api/stores", async (_req, res) => {
    const stores = await storage.getStores();
    res.json(stores);
  });


  app.post("/api/stores/update-professional-status", async (req, res) => {
    if (!req.user?.isAdmin) return res.status(403).json({ error: "Admin privileges required" });

    try {
      const stores = await storage.getStores();
      let updatedCount = 0;

      for (const store of stores) {
        const chainName = store.chainAffiliation?.toLowerCase() || '';
        const isNonProfessionalChain = chainName === 'byggmax' || chainName === 'k-bygg';
        const shouldBeProfessional = !isNonProfessionalChain;

        // Only update if the status needs to change
        if (store.isForProfessionals !== shouldBeProfessional) {
          await storage.updateStore(store.id, {
            isForProfessionals: shouldBeProfessional
          });
          updatedCount++;
        }
      }

      const updatedStores = await storage.getStores();
      res.json({ 
        success: true, 
        message: `Updated ${updatedCount} stores`, 
        updatedCount,
        stores: updatedStores
      });
    } catch (error) {
      console.error('Failed to update store professional status:', error);
      res.status(500).json({ error: "Failed to update stores" });
    }
  });

  app.post("/api/stores/upload", upload.excel.single('file'), async (req, res) => {
    try {
      if (!req.user?.isAdmin) {
        return res.status(403).json({ error: "Admin privileges required" });
      }

      if (!req.file) {
        console.error('File upload failed - no file received');
        return res.status(400).json({ error: "No file uploaded" });
      }

      console.log('Processing Excel file:', {
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        buffer: req.file.buffer ? 'Buffer present' : 'No buffer'
      });

      // Read the Excel file
      const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });

      // Validate workbook structure
      if (!workbook.SheetNames.length) {
        throw new Error('Excel file contains no sheets');
      }

      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!worksheet) {
        throw new Error('Could not read worksheet');
      }

      // Convert to JSON with specific headers
      const data = xlsx.utils.sheet_to_json<ExcelStoreRow>(worksheet, {
        raw: false,
        dateNF: 'yyyy-mm-dd'
      });

      console.log('Parsed Excel data:', {
        rowCount: data.length,
        sampleRow: data[0] ? JSON.stringify(data[0]) : 'No data'
      });

      if (!data.length) {
        throw new Error('No data found in Excel file');
      }

      let imported = 0;
      const errors = [];

      for (const row of data) {
        try {
          // Validate required fields
          if (!row.Name || !row["Street Address"] || !row.City) {
            throw new Error('Missing required fields (Name, Street Address, or City)');
          }

          // Convert latitude/longitude to numbers, defaulting to 0 if invalid
          const latitude = parseFloat(row.Latitude || '0') || 0;
          const longitude = parseFloat(row.Longitude || '0') || 0;

          // Parse product categories if provided
          let productCategories: string[] = [];
          if (row["Product Categories"]) {
            try {
              // Assume product categories are comma-separated
              productCategories = row["Product Categories"]
                .split(',')
                .map(cat => cat.trim())
                .filter(cat => cat.length > 0);
            } catch (e) {
              console.error('Failed to parse product categories:', e);
            }
          }

          // Parse isForProfessionals field (accept "yes", "true", "1" as true values)
          const isForProfessionals = row["For Professionals"] 
            ? ["yes", "true", "1"].includes(row["For Professionals"].toLowerCase().trim())
            : false;

          const store = {
            name: row.Name.trim(),
            streetAddress: row["Street Address"].trim(),
            postalCode: (row["Postal Code"] || '').trim(),
            city: row.City.trim(),
            phone: (row["Phone Number"] || '').trim(),
            openingHours: (row["Opening Hours"] || '').trim(),
            latitude,
            longitude,
            chainAffiliation: row["Chain Affiliation"] ? row["Chain Affiliation"].trim() : null,
            isForProfessionals,
            productCategories,
          };

          console.log('Attempting to create store:', store);

          await storage.createStore(store);
          imported++;
          console.log(`Successfully imported store: ${store.name}`);
        } catch (error: any) {
          const errorMsg = `Row ${imported + 1}: ${error.message}`;
          console.error(errorMsg, { row });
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

  app.post("/api/products/upload", upload.excel.single('file'), async (req, res) => {
    if (!req.user?.isAdmin) return res.sendStatus(403);

    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded or invalid file type" });
    }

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
      const errors = [];

      for (const row of data) {
        try {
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
        } catch (error: any) {
          const errorMsg = `Error in row ${imported + 1}: ${error.message}`;
          console.error(errorMsg, row);
          errors.push(errorMsg);
        }
      }

      res.json({ 
        imported,
        success: true,
        errors: errors.length ? errors : undefined
      });
    } catch (error: any) {
      console.error('Excel upload error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/store/:id/logo", upload.image.single('file'), async (req, res) => {
    console.log("Logo upload request received for store ID:", req.params.id);
    
    // Check authentication
    if (!req.user) {
      console.error("Logo upload: User not authenticated");
      return res.status(401).send("Authentication required");
    }
    
    if (!req.user.isAdmin) {
      console.error("Logo upload: User is not an admin", req.user);
      return res.status(403).send("Admin privileges required");
    }
    
    // Check file
    console.log("File received:", req.file ? {
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      buffer: req.file.buffer ? `${req.file.buffer.length} bytes` : 'No buffer'
    } : 'No file');
    
    if (!req.file) {
      return res.status(400).send("No file uploaded or invalid file type");
    }

    try {
      // Get store
      const storeId = parseInt(req.params.id);
      console.log("Looking up store with ID:", storeId);
      
      if (isNaN(storeId)) {
        return res.status(400).send("Invalid store ID");
      }
      
      const store = await storage.getStore(storeId);
      
      if (!store) {
        console.error("Store not found with ID:", storeId);
        return res.status(404).send("Store not found");
      }
      
      console.log("Store found:", store);
      
      if (!store.chainAffiliation) {
        console.error("Store has no chain affiliation:", store);
        return res.status(400).send("Store has no chain affiliation");
      }

      // Create directory if needed
      const logoDir = path.join(process.cwd(), 'client', 'public', 'logos');
      console.log("Logo directory path:", logoDir);
      
      try {
        await fs.mkdir(logoDir, { recursive: true });
        console.log("Ensured logo directory exists");
      } catch (dirError) {
        console.error("Failed to create logo directory:", dirError);
        return res.status(500).send("Failed to create logo directory");
      }

      // Generate filename and path
      const filename = `${store.chainAffiliation.toLowerCase().replace(/\s+/g, '-')}.png`;
      const filepath = path.join(logoDir, filename);
      console.log("Logo will be saved as:", filepath);

      // Write the file
      try {
        await fs.writeFile(filepath, req.file.buffer);
        console.log("Logo file written successfully");
      } catch (writeError) {
        console.error("Failed to write logo file:", writeError);
        return res.status(500).send("Failed to write logo file");
      }
      
      // Update all stores with the same chain affiliation
      const stores = await storage.getStores();
      const storesWithSameChain = stores.filter(s => 
        s.chainAffiliation && 
        s.chainAffiliation.toLowerCase() === store.chainAffiliation!.toLowerCase()
      );
      
      console.log(`Updated logo for chain "${store.chainAffiliation}" used by ${storesWithSameChain.length} stores`);

      // Send response
      const response = { 
        success: true, 
        filename,
        storesAffected: storesWithSameChain.length 
      };
      
      console.log("Sending successful response:", response);
      res.json(response);
    } catch (error) {
      console.error('Logo upload error:', error);
      res.status(500).send("Failed to upload logo: " + (error instanceof Error ? error.message : "Unknown error"));
    }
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