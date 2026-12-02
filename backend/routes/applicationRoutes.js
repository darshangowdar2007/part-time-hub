
const express = require("express");
const router = express.Router();

const Application = require("../models/Application");
const Job = require("../models/Job");
const protect = require("../middleware/authMiddleware");

// ==========================================
// STUDENT: Apply for a job
// ==========================================
router.post("/", protect, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Only students can apply for jobs."
      });
    }

    const {
      jobId,
      applicantType,
      applicantName,
      email,
      phone,
      college,
      education,
      skills,
      experience,
      introduction
    } = req.body;

    if (!jobId) {
      return res.status(400).json({
        message: "Job ID is required."
      });
    }

    const job = await Job.findOne({
      _id: jobId,
      status: "Open"
    });

    if (!job) {
      return res.status(404).json({
        message: "Job not found or no longer open."
      });
    }

    if (job.employer.toString() === req.user.userId) {
      return res.status(400).json({
        message: "You cannot apply for your own job."
      });
    }

    if (
      !applicantName ||
      !email ||
      !phone ||
      !skills ||
      !introduction
    ) {
      return res.status(400).json({
        message: "Please fill all required application details."
      });
    }

    const application = await Application.create({
      job: job._id,
      student: req.user.userId,
      employer: job.employer,
      applicantType,
      applicantName,
      email,
      phone,
      college,
      education,
      skills,
      experience,
      introduction
    });

    return res.status(201).json({
      message: "Application submitted successfully!",
      application
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already applied for this job."
      });
    }

    console.error("Application creation error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
});


// ==========================================
// STUDENT: View my applications
// ==========================================
router.get("/mine", protect, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Only students can view their applications."
      });
    }

    const applications = await Application.find({
      student: req.user.userId
    })
      .populate("job")
      .populate("employer", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      applications
    });

  } catch (error) {
    console.error("My applications error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
});


// ==========================================
// EMPLOYER: View received applications
// ==========================================
router.get("/received", protect, async (req, res) => {
  try {
    if (req.user.role !== "employer") {
      return res.status(403).json({
        message: "Only employers can view applications."
      });
    }

    const applications = await Application.find({
      employer: req.user.userId
    })
      .populate("job", "title company location category")
      .populate("student", "name email phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      applications
    });

  } catch (error) {
    console.error("Received applications error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
});


// ==========================================
// EMPLOYER: Accept or Reject an application
// ==========================================
router.patch("/:id/status", protect, async (req, res) => {
  try {
    if (req.user.role !== "employer") {
      return res.status(403).json({
        message: "Only employers can update application status."
      });
    }

    const { status } = req.body;

    if (!["Accepted", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be Accepted or Rejected."
      });
    }

    const application = await Application.findOneAndUpdate(
      {
        _id: req.params.id,
        employer: req.user.userId
      },
      {
        $set: {
          status: status
        }
      },
      {
        new: true,
        runValidators: false
      }
    );

    if (!application) {
      return res.status(404).json({
        message: "Application not found."
      });
    }

    return res.status(200).json({
      message: `Application ${status.toLowerCase()} successfully!`,
      application
    });

  } catch (error) {
    console.error("Application status update error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
});


// ==========================================
// EXPORT ROUTER
// ==========================================
module.exports = router;
