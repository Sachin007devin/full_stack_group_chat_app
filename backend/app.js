
require('dotenv').config();
const cors = require('cors')
const express = require('express')
const app = express()
const http = require('http')

const server = http.createServer(app)
const socketIo = require('./socket_io/index')

app.use(cors({
    origin: [process.env.ALLOWED_DOMAIN],
    credentials: true
}))

// socket.io connection
const {io,onlineClients} = socketIo(server)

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

app.set('onlineClients',onlineClients)
app.set('io',io)

db.sync({ alter: true }).then(() => {
    server.listen(process.env.PORT, () => console.log('Express + Socket.io Server running on port', process.env.PORT))
}).catch(error => { throw error })
