

module.exports = (socket,onlineClients,userId,io)=>{
    socket.on('disconnect', () => {
        onlineClients.delete(userId)

        io.emit('online_users', Array.from(onlineClients.keys()))
    })
}