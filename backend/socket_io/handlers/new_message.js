
module.exports = (onlineClients,io,receiverId,newMessage)=>{
    const receiverSocketId = onlineClients.get(parseInt(receiverId,10))

    if(receiverSocketId){
      io.to(receiverSocketId).emit('new_message',newMessage)
    }
}