const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const { MongoClient } = require("mongodb");

const app = express();
const client = new MongoClient(process.env.MONGO_URI);

let db;
function verifyToken(req, res, next) {
    const authHeader = req.headers["authorization"];

    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Access denied. No token provided."
        });
    }
    try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;

    next();

} catch (error) {
    return res.status(403).json({
        success: false,
        message: "Invalid or expired token."
    });
}
}

async function connectDB() {
    try {
        await client.connect();

        db = client.db("portfolio");

        console.log("MongoDB connected successfully!");
    } catch (error) {
        console.error("MongoDB connection failed:", error);
    }
}

connectDB();
app.use(express.json());
app.use(cors());
const contactLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 5,
    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});


app.post("/api/contact", contactLimiter, async (req, res) => { 
    const name = req.body.name?.trim();
    const email = req.body.email?.trim();
    const message = req.body.message?.trim();

    // Check for empty fields
    if (!name || !email || !message) {
        return res.status(400).json({
            success: false,
            message: "Please fill in all fields."
        });
    }

    // Check email format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid email address."
        });
    }

    // Check message length
    if (message.length > 500) {
        return res.status(400).json({
            success: false,
            message: "Message must be 500 characters or fewer."
        });
    }

    try {
        const result = await db.collection("contacts").insertOne({
            name: name,
            email: email,
            message: message,
            createdAt: new Date()
        });

        console.log("Contact saved with ID:", result.insertedId);

        res.json({
            success: true,
            message: "Your message was saved successfully!"
        });

    } catch (error) {
        console.error("Failed to save contact:", error);

        res.status(500).json({
            success: false,
            message: "Unable to save message."
        });
    }
});


app.get("/api/contacts", async (req, res) => {
    try {
        const contacts = await db.collection("contacts")
            .find()
            .toArray();

        res.json(contacts);

    } catch (error) {
        console.error("Failed to retrieve contacts:", error);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve contacts."
        });
    }
});


const { ObjectId } = require("mongodb");

app.put("/api/contacts/:id", verifyToken, async (req, res) => {
    try {
        const contactId = new ObjectId(req.params.id);
        const newEmail = req.body.email;

        const result = await db.collection("contacts").updateOne(
            { _id: contactId },
            { $set: { email: newEmail } }
        );

        res.json({
            success: true,
            message: "Contact updated successfully!",
            modifiedCount: result.modifiedCount
        });

    } catch (error) {
        console.error("Update failed:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update contact."
        });
    }
});

app.delete("/api/contacts/:id", verifyToken, async (req, res) => {
    try {
        const contactId = new ObjectId(req.params.id);

        const result = await db.collection("contacts").deleteOne({
            _id: contactId
        });

        res.json({
            success: true,
            message: "Contact deleted successfully!",
            deletedCount: result.deletedCount
        });

    } catch (error) {
        console.error("Delete failed:", error);

        res.status(500).json({
            success: false,
            message: "Unable to delete contact."
        });
    }
});


app.post("/api/register", async (req, res) => {
    const { name, email, password } = req.body;

    const normalizedEmail = email?.trim().toLowerCase();

    if (!name || !email || !password) {
        return res.status(400).json({
            success: false,
            message: "All fields are required."
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            success: false,
            message: "Password must contain at least 8 characters."
        });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid email address."
        });
    }

    try {
        const existingUser = await db.collection("users").findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await db.collection("users").insertOne({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            createdAt: new Date()
        });

        res.json({
            success: true,
            message: "Registration successful!"
        });

    } catch (error) {
        console.error("Registration failed:", error);

        res.status(500).json({
            success: false,
            message: "Registration failed."
        });
    }
});

app.post("/api/login", async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
    return res.status(400).json({
        success: false,
        message: "Email and password are required."
    });
}
    const normalizedEmail = email?.trim().toLowerCase();

const user = await db.collection("users").findOne({
    email: normalizedEmail
});
if (!user) {
    return res.status(401).json({
        success: false,
        message: "Invalid email or password."
    });
}
const passwordMatch = await bcrypt.compare(
    password,
    user.password
);

if (!passwordMatch) {
    return res.status(401).json({
        success: false,
        message: "Invalid email or password."
    });
}
const token = jwt.sign(
    { userId: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
);
 res.json({
    success: true,
    message: "Login successful!",
    token: token,
    user: {
        id: user._id,
        name: user.name,
        email: user.email
    }
});
});
app.get("/api/contacts", verifyToken, async (req, res) => {
    res.json({
        success: true,
        message: "You accessed the protected route!",
        userId: req.user.userId
    });
});
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
