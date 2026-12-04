
require('dotenv').config();
const cors = require('cors')
const express = require('express')
const app = express()
const http = require('http')
const jwt = require('jsonwebtoken')

const server = http.createServer(app)
const { Server } = require('socket.io')

app.use(cors({
    origin: [process.env.ALLOWED_DOMAIN],
    credentials: true
}))

// socket.io connection
const io = new Server(server, {
    cors: {
        origin: [process.env.ALLOWED_DOMAIN],
        methods: ['GET', 'POST'],
        credentials: true
    }
})


app.use(express.json())

app.use((err, req, res, next) => {
    res.status(500).json({
        message: 'Some Internal error occured!!',
        err
    })
})

const db = require('./service/db.connection')

//models
require('./models/user.model')
require('./models/message.model')
//routes
const userRoutes = require('./routes/user.routes')
const messageRoutes = require('./routes/message.routes')

app.use('/user', userRoutes)
app.use('/api/messages', messageRoutes)

//socket.io config

const onlineClients = new Map()

//socket authentication
io.use((socket, next) => {
    try {
        const token = socket.handshake.auth?.token
        if (!token) return next(new Error('Token missing!!'))

        const decoded = jwt.verify(token, process.env.SECRET_KEY)
        socket.userId = decoded.id
        next()

    } catch (error) {
        console.error('Socket Auth Error:', error.message);
        next(new Error('Invalid token'));
    }

})

// socket connection

io.on('connection', (socket) => {
    const userId = socket.userId
    onlineClients.set(userId, socket.id)

    io.emit('online_users', Array.from(onlineClients.keys()))

    // typing part 
    socket.on('typing', ({ receiverId }) => {
        const receiverSocketId = onlineClients.get(parseInt(receiverId, 10))
        if (receiverSocketId) {
            io.to(receiverSocketId).emit('user_typing', { senderId: userId })
        }
    })

    // disconnect part
    socket.on('disconnect', () => {
        onlineClients.delete(userId)

        io.emit('online_users', Array.from(onlineClients.keys()))
    })
})

app.set('io', io)
app.set('onlineClients', onlineClients)


db.sync({ alter: true }).then(() => {
    server.listen(process.env.PORT, () => console.log('Express + Socket.io Server running on port', process.env.PORT))
}).catch(error => { throw error })
