
module.exports = (io,onlineClients,userId,socketId)=>{
    onlineClients.set(userId, socketId)

    io.emit('online_users', Array.from(onlineClients.keys()))

}