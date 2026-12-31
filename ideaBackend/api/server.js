const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');

require('dotenv').config();
const db = require("./Model/index.js");
const { initSocket } = require('./Helper/socket.js'); // ✅

const app = express();
const server = http.createServer(app);

// ✅ Socket initialize karo
initSocket(server);

app.use(cors());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const authRouter    = require('./Routes/AuthRoutes/AuthRoutes.js');
const userRouter    = require('./Routes/UserRoutes/UserRoutes.js');
const postRouter    = require('./Routes/PostRoutes/PostRoutes.js');
const messageRouter = require('./Routes/MessageRoutes/MessageRoutes.js');
const categoriesRouter = require('./Routes/CategoryRoutes/CategoryRoutes.js')
const notificationRouter = require('./Routes/NotificationRoutes/NotificationRoutes.js');
const shareRouter = require('./Routes/ShareRoutes/ShareRoutes.js');

app.use("/api/auth",     authRouter);
app.use("/api/users",    userRouter);
app.use("/api/posts",    postRouter);
app.use("/api/messages", messageRouter); // ✅
app.use("/api/categories", categoriesRouter);
app.use("/api/notifications", notificationRouter);
app.use("/share", shareRouter); // WhatsApp waghera ke preview wala link

app.get('/api', (req, res) => {
    res.status(200).json({ status: 200, message: "API's are working" });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

module.exports = { server };