import mongoose, { Document, Schema } from 'mongoose';

export interface IAttachment extends Document {
  fileName: string;
  fileUrl: string;
  fileSize: number;
  fileType: string;
  uploadedBy: mongoose.Types.ObjectId;
  taskId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const AttachmentSchema: Schema = new Schema(
  {
    fileName: { type: String, required: true },
    fileUrl: { type: String, required: true },
    fileSize: { type: Number, required: true },
    fileType: { type: String, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
  },
  { timestamps: true }
);

export default mongoose.model<IAttachment>('Attachment', AttachmentSchema);
