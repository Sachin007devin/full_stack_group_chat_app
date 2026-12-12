const { Server } = require("socket.io")
const socketAuth = require('./middleware/authentication')
const online_users = require('./handlers/online_users')
const user_typing = require("./handlers/user_typing")
const user_disconnect = require("./handlers/user_disconnect")

module.exports = (server)=>{

const io = new Server(server, {
    cors: {
        origin: [process.env.ALLOWED_DOMAIN],
        methods: ['GET', 'POST'],
        credentials: true
    }
})

socketAuth(io)
// socket connection
const onlineClients = new Map()

io.on('connection', (socket) => {
    const userId = socket.userId
    online_users(io,onlineClients,userId,socket.id)
    // typing part 
    user_typing(socket,onlineClients,io,userId)

    // disconnect part
    user_disconnect(socket,onlineClients,userId,io)
})

return {io,onlineClients}
}