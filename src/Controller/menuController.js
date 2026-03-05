import { Op } from "sequelize";
import { MenuItem } from "../Model/menuItemModel.js";
import { Category } from "../Model/categoryModel.js";

export const getMenu = async (req, res) => {
  try {
    const { category, search } = req.query;
    const where = { isAvailable: true };

    if (category) {
      where.category = category;
    }
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const items = await MenuItem.findAll({
      where,
      order: [["createdAt", "DESC"]],
    });

    res.status(200).send({ data: items });
  } catch (e) {
    console.error("getMenu error:", e);
    res.status(500).send({ message: e.message });
  }
};

export const createMenuItem = async (req, res) => {
  try {
    console.log("req.body:", req.body);
    console.log("req.file:", req.file);
    
    const { name, description, price, category, categoryId, isSpecial, isAvailable, prepTimeMinutes } = req.body;

    if (!name || !description || !price || !category) {
      return res.status(400).send({ message: "All fields are required" });
    }

    const imageUrl = req.file ? `/uploads/menu/${req.file.filename}` : req.body.imageUrl || null;

    const item = await MenuItem.create({
      name,
      description,
      price,
      imageUrl,
      category,
      categoryId: categoryId || null,
      prepTimeMinutes: prepTimeMinutes ? Number(prepTimeMinutes) : 5,
      isAvailable: isAvailable === 'false' ? false : true,
      isSpecial: isSpecial === 'true' || isSpecial === true,
    });

    res.status(201).send({ data: item, message: "Menu item created" });
  } catch (e) {
    console.error("createMenuItem error:", e);
    res.status(500).send({ message: e.message });
  }
};

export const updateMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await MenuItem.findByPk(id);
    if (!item) return res.status(404).send({ message: "Menu item not found" });

    const { name, description, price, category, isAvailable, isSpecial, prepTimeMinutes } = req.body;
    
    if (name) item.name = name;
    if (description) item.description = description;
    if (price) item.price = price;
    if (category) item.category = category;
    if (prepTimeMinutes) item.prepTimeMinutes = Number(prepTimeMinutes);
    if (req.file) item.imageUrl = `/uploads/menu/${req.file.filename}`;
    else if (req.body.imageUrl) item.imageUrl = req.body.imageUrl;
    if (typeof isAvailable !== 'undefined') item.isAvailable = isAvailable === 'false' ? false : Boolean(isAvailable);
    if (typeof isSpecial !== 'undefined') item.isSpecial = isSpecial === 'true' || isSpecial === true;

    await item.save();
    res.status(200).send({ data: item, message: "Menu item updated" });
  } catch (e) {
    res.status(500).send({ message: e.message });
  }
};

export const deleteMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await MenuItem.findByPk(id);
    if (!item) return res.status(404).send({ message: "Menu item not found" });

    await item.destroy();
    res.status(200).send({ message: "Menu item deleted" });
  } catch (e) {
    res.status(500).send({ message: e.message });
  }
};

export const getCategories = async (req, res) => {
  try {
    const categories = await Category.findAll({ where: { isActive: true } });
    res.status(200).send({ data: categories });
  } catch (e) {
    res.status(500).send({ message: e.message });
  }
};
