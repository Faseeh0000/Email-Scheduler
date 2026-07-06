import EmailList from "../model/EmailList.js";
import { successResponse } from "../middleware/responseMiddleware.js";

export const createList = async (req, res) => {
  const list = await EmailList.create({
    ...req.body,
    user: req.user.id,
  });

  return successResponse(
    res,
    "List created successfully",
    list,
    201
  );
};

export const getLists = async (req, res) => {
 
   const page = Number(req.query.page) || 1;

  const limit = Number(req.query.limit) || 10;

  const skip = (page - 1) * limit;

  const lists = await EmailList.find({ campaign: req.params.id })
    .skip(skip)
    .limit(limit)
    .sort({
      createdAt: -1,
    });

  const total = await EmailList.countDocuments({ campaign: req.params.id });

  return successResponse(
    res,
    "Lists retrieved successfully",
    {
      total,
      page,
      pages: Math.ceil(total / limit),
      lists
    }
  );
};

export const searchRecipients = async (req, res) => {
 try{
  const keyword = req.query.keyword;

  const lists = await EmailList.find({
    "name": {
      $regex: keyword,
      $options: "i",
    },
  });

  return successResponse(
    res,
    "Recipient search successful",
    lists
  ); } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updateList = async (req, res) => {
  try{
    const list = await EmailList.findByIdAndUpdate(
    req.params.id,
     req.body, {
    returnDocument:"after",
  });

  return successResponse(
    res,
    "List updated successfully",
    list
  ); } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteList = async (req, res) => {
  try{
    await EmailList.findByIdAndDelete(req.params.id);

  return successResponse(
    res,
    "List deleted successfully"
  ); } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

