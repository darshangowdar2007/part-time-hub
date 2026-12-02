
const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    applicantType: {
      type: String,
      enum: ["Student", "General Applicant"],
      default: "Student"
    },

    applicantName: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      trim: true
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    college: {
      type: String,
      default: ""
    },

    education: {
      type: String,
      default: ""
    },

    skills: {
      type: String,
      required: true
    },

    experience: {
      type: String,
      default: ""
    },

    introduction: {
      type: String,
      required: true
    },

    resume: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected"],
      default: "Pending"
    }
  },
  { timestamps: true }
);

// One application per applicant per job
applicationSchema.index(
  { job: 1, student: 1 },
  { unique: true }
);

module.exports = mongoose.model("Application", applicationSchema);
