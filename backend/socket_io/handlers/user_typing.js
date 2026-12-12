

module.exports = (socket,onlineClients,io,userId)=>{
    socket.on('typing', ({ receiverId }) => {
        const receiverSocketId = onlineClients.get(parseInt(receiverId, 10))
        if (receiverSocketId) {
            io.to(receiverSocketId).emit('user_typing', { senderId: userId })
        }
    })
}