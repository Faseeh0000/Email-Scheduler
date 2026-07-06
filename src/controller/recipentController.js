import Recipent from "../model/Recipents.js";
import { successResponse } from "../middleware/responseMiddleware.js";

export const createRecipent = async (req, res) => {
  const list = await Recipent.create({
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
export const createbulkRecipients = async (req, res) => {
  try {
    const { emails, list } = req.body;

    const recipients = emails.map(email => ({
      email,
      list,
      user: req.user.id
    }));

    const inserted = await Recipent.insertMany(recipients);

    return successResponse(
      res,
      "Recipients added successfully",
      inserted,
      201
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getRecipents = async (req, res) => {
  const lists = await Recipent.find({
    user: req.user.id,
  });

  return successResponse(
    res,
    "Lists retrieved successfully",
    lists
  );
};

export const searchRecipients = async (req, res) => {
  try{
    const keyword = req.query.keyword;

  const lists = await Recipent.find({
    email: {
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

export const updateRecipent = async (req, res) => {
 try{ const list = await Recipent.findByIdAndUpdate(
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

export const deleteRecipent = async (req, res) => {
 try{ await Recipent.findByIdAndDelete(req.params.id);

  return successResponse(
    res,
    "List deleted successfully"
  ); } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

