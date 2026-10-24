import express from "express";
import { authRouter } from "./routes/auth.routes";
import cors from "cors";

const app = express();

app.use(cors())
app.use(express.json())

app.use("/api/v1/auth", authRouter);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Global Server Error:", err);
    res.status(500).json({ message: err?.message || "Internal server error" });
});

app.listen(4000, () => {
    console.log("server is started", 4000)
})