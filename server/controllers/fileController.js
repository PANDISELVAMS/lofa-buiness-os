import streamifier from "streamifier";
import cloudinary from "../config/cloudinary.js";
import FileUpload from "../models/FileUpload.js";
import asyncHandler from "../utils/asyncHandler.js";

const streamUpload = (buffer, folder) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder, resource_type: "auto" }, (error, result) => {
      if (result) resolve(result);
      else reject(error);
    });
    streamifier.createReadStream(buffer).pipe(stream);
  });
};

export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "No file provided" });
  }

  const { kind = "general", id } = req.body;
  const result = await streamUpload(req.file.buffer, `lofa-business-os/${req.user.organization}/${kind}`);

  const file = await FileUpload.create({
    organization: req.user.organization,
    uploadedBy: req.user._id,
    name: req.file.originalname,
    url: result.secure_url,
    publicId: result.public_id,
    type: req.file.mimetype,
    size: req.file.size,
    relatedTo: { kind, id: id || undefined },
  });

  res.status(201).json({ success: true, file });
});

export const getFiles = asyncHandler(async (req, res) => {
  const { kind, id } = req.query;
  const query = { organization: req.user.organization };
  if (kind) query["relatedTo.kind"] = kind;
  if (id) query["relatedTo.id"] = id;

  const files = await FileUpload.find(query).sort({ createdAt: -1 });
  res.status(200).json({ success: true, files });
});

export const deleteFile = asyncHandler(async (req, res) => {
  const file = await FileUpload.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!file) return res.status(404).json({ success: false, message: "File not found" });

  await cloudinary.uploader.destroy(file.publicId);
  await file.deleteOne();

  res.status(200).json({ success: true, message: "File deleted" });
});
