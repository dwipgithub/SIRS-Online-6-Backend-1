import { TabMenuRL } from "../models/TabMenuRL.js";

// GET /apisirs6v2/tab-menu-rl          -> semua RL
// GET /apisirs6v2/tab-menu-rl?kode=RL32 -> satu RL
export const getTabMenuRL = async (req, res) => {
  try {
    const where = req.query.kode ? { kode_rl: String(req.query.kode) } : {};
    const data = await TabMenuRL.findAll({
      attributes: ["kode_rl", "nama", "sirs_manual", "satusehat"],
      where,
      order: [["urutan", "ASC"]],
    });
    return res.status(200).json({ status: true, data });
  } catch (error) {
    console.error("Error getTabMenuRL:", error);
    return res.status(500).json({
      status: false,
      message: "Gagal mengambil konfigurasi tab menu RL",
    });
  }
};
