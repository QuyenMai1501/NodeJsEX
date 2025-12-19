import express from "express";
import type { Request, Response } from "express";
import type { Product } from "./models/Product.js";

const app = express();
const hostname = "127.0.0.1";
const port = 9999;

app.use(express.json());

let nextId = 1;
const products: Product[] = [
    { id: nextId++, name: "Nintendo Switch", price: 299, category: "Console" },
    { id: nextId++, name: "DualSense Controller", price: 69, category: "Accessory" },
];

function validateProductPayload(data: Partial<Product>, requireAll = true): string[] {
    const errors: string[] = [];
    if (requireAll || data.name !== undefined) {
        if (typeof data.name !== "string" || data.name.trim().length < 5) {
            errors.push("name must be a string with at least 5 characters");
        }
    }
    if (requireAll || data.price !== undefined) {
        if (typeof data.price !== "number" || Number.isNaN(data.price) || data.price <= 0) {
            errors.push("price must be a positive number");
        }
    }
    return errors;
}

app.get("/products", (req: Request, res: Response) => {
    const nameQuery =
        typeof req.query.name === "string" ? req.query.name.trim().toLowerCase() : "";
    const pageParam = Number(req.query.page ?? "1");
    const pageSizeParam = Number(req.query.pageSize ?? "10");

    const page = Number.isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;
    const pageSize = Number.isNaN(pageSizeParam) || pageSizeParam < 1 ? 10 : pageSizeParam;

    let filtered = products;
    if (nameQuery) {
        filtered = filtered.filter((p) => p.name.toLowerCase().includes(nameQuery));
    }

    const start = (page - 1) * pageSize;
    const data = filtered.slice(start, start + pageSize);

    res.status(200).json({
        data,
        pagination: {
            page,
            pageSize,
            totalItems: filtered.length,
            totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
        },
    });
});

app.get("/products/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const product = products.find((p) => p.id === id);
    if (!product) {
        return res.status(404).json({ message: `Product ${id} not found` });
    }
    res.status(200).json(product);
});

app.post("/products", (req: Request, res: Response) => {
    const errors = validateProductPayload(req.body, true);
    if (errors.length) {
        return res.status(400).json({ errors });
    }
    const newProduct: Product = {
        id: nextId++,
        name: req.body.name.trim(),
        price: req.body.price,
        category: req.body.category,
    };
    products.push(newProduct);
    res.status(201).json(newProduct);
});

app.put("/products/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const product = products.find((p) => p.id === id);
    if (!product) {
        return res.status(404).json({ message: `Product ${id} not found` });
    }
    const errors = validateProductPayload(req.body, false);
    if (errors.length) {
        return res.status(400).json({ errors });
    }
    if (req.body.name !== undefined) product.name = req.body.name.trim();
    if (req.body.price !== undefined) product.price = req.body.price;
    if (req.body.category !== undefined) product.category = req.body.category;
    res.status(200).json(product);
});

app.delete("/products/:id", (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const index = products.findIndex((p) => p.id === id);
    if (index === -1) {
        return res.status(404).json({ message: `Product ${id} not found` });
    }
    products.splice(index, 1);
    res.sendStatus(204);
});

app.listen(port, hostname, () => {
    console.log(`Server is running at http://${hostname}:${port}`);
});
