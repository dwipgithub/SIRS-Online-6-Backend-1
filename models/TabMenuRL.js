import { DataTypes } from "sequelize";
import { databaseSIRS } from "../config/Database.js";

// Konfigurasi ON/OFF tab SIRS (Manual) & tab SATUSEHAT per RL
// (lihat database/tab_menu_rl.sql).
export const TabMenuRL = databaseSIRS.define("tab_menu_rl", {
  kode_rl: { type: DataTypes.STRING },
  nama: { type: DataTypes.STRING },
  sirs_manual: { type: DataTypes.BOOLEAN },
  satusehat: { type: DataTypes.BOOLEAN },
  urutan: { type: DataTypes.INTEGER },
});
