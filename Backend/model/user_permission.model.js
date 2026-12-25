import mongoose from 'mongoose';

const userPermissionSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    permissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Permission',
      required: true,
    },
    effect: {
      type: String,
      enum: ['allow', 'deny'],
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

userPermissionSchema.index(
  { organizationId: 1, userId: 1, permissionId: 1 },
  { unique: true }
);

const UserPermission = mongoose.model('UserPermission', userPermissionSchema);

export default UserPermission;
