import { runScanAgent } from "../services/scanAgentServices.js";

export const scanController = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "File is required"
      });
    }

    const result = await runScanAgent({
      fileBuffer: req.file.buffer,
      mimeType: req.file.mimetype,
      exam: req.body.exam || "NEET",
      targetYear: req.body.targetYear || "2026"
    });

    return res.status(200).json({
      success: true,
      ...result
    });

  } catch (err) {
    console.error("Scan API error:", err);
    return res.status(500).json({
      success: false,
      error: "Scan AI Agent failed"
    });
  }
};
