
import express from "express";
import mysql from "mysql2";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

const pool = mysql.createPool({
    host: process.env.HOST,
    user: process.env.USER,
    password: process.env.PASSWORD,
    database: process.env.DATABASE,
    port: process.env.DBPORT
});

// Főoldal
app.get("/", (req, res) => {
    res.status(200).json({ message: "Működik" });
});

// 1. Összes bérlet listázása, típusnévvel, ár szerint növekvően
app.get("/berletek", (req, res) => {
    pool.query(
        `SELECT 
            b.id,
            b.megnevezes,
            b.ar,
            b.ervenyes_napok,
            b.diak_kedvezmeny,
            t.nev AS tipus_nev
        FROM berletek b
        INNER JOIN tipusok t ON b.tipus_id = t.id
        ORDER BY b.ar ASC`,
        (err, result) => {
            if (err) {
                return res.status(500).json({ hiba: err.message });
            }

            res.status(200).json(result);
        }
    );
});

// 2. Diákkedvezményes, legfeljebb 30 napig érvényes bérletek
app.get("/berletek/elerheto", (req, res) => {
    pool.query(
        `SELECT *
        FROM berletek
        WHERE diak_kedvezmeny = 1
        AND ervenyes_napok <= 30`,
        (err, result) => {
            if (err) {
                return res.status(500).json({ hiba: err.message });
            }

            res.status(200).json(result);
        }
    );
});

// 3. Keresés megnevezés alapján
app.get("/berletek/kereses/:szoveg", (req, res) => {
    const szoveg = req.params.szoveg;

    pool.query(
        `SELECT *
        FROM berletek
        WHERE megnevezes LIKE ?`,
        [`%${szoveg}%`],
        (err, result) => {
            if (err) {
                return res.status(500).json({ hiba: err.message });
            }

            res.status(200).json(result);
        }
    );
});

// 4. Típusonkénti statisztika
app.get("/tipusok/statisztika", (req, res) => {
    pool.query(
        `SELECT
            t.nev AS tipus_nev,
            COUNT(b.id) AS berletek_szama,
            ROUND(AVG(b.ar), 1) AS atlagos_ar
        FROM tipusok t
        LEFT JOIN berletek b ON t.id = b.tipus_id
        GROUP BY t.id, t.nev`,
        (err, result) => {
            if (err) {
                return res.status(500).json({ hiba: err.message });
            }

            res.status(200).json(result);
        }
    );
});

// 5. Drága bérletek (20 000 Ft felett)
app.get("/berletek/dragak", (req, res) => {
    pool.query(
        `SELECT
            megnevezes,
            ar,
            ervenyes_napok
        FROM berletek
        WHERE ar > 20000
        ORDER BY ervenyes_napok DESC`,
        (err, result) => {
            if (err) {
                return res.status(500).json({ hiba: err.message });
            }

            res.status(200).json(result);
        }
    );
});

// Szerver indítása
app.listen(PORT, () => {
    console.log(`Server is running on: http://localhost:${PORT}`);
});
