// Mock Database for WhatsApp-style Contacts & Messages
// const chatData = {
//   1: {
//     id: 1,
//     name: "Neon Arcade Lounge",
//     avatar: "🎮",
//     status: "24 squad members online",
//     online: true,
//     unread: 2,
//     time: "11:52 PM",
//     preview: "Watch party starting now! Dropped synthwave stems.",
//     messages: [
//       { sender: "@sora", text: "bro who saw the latest cyberpunk tournament qualifiers??", time: "11:48 PM", incoming: true },
//       { sender: "@kal.wav", text: "Watch party starting now! Dropped the synthwave album stems in the audio channel. Turn bass up 🎛️", time: "11:50 PM", incoming: true },
//       { type: "voice", sender: "@sora", duration: "0:38", time: "11:51 PM", incoming: true },
//       { sender: "You", text: "omg that flick was unreal!! i'm hopping on discord voice in 5 mins after grabbing boba 🧋", time: "11:52 PM", incoming: false, status: "Delivered" }
//     ]
//   },
//   2: {
//     id: 2,
//     name: "Sora ⚡",
//     avatar: "🦊",
//     status: "Online",
//     online: true,
//     unread: 0,
//     time: "10:14 PM",
//     preview: "Let's run ranked matches tonight!",
//     messages: [
//       { sender: "Sora", text: "Yo, are we locking in for the raid tonight?", time: "10:10 PM", incoming: true },
//       { sender: "You", text: "Yeah absolutely, give me 20 minutes.", time: "10:14 PM", incoming: false, status: "Read" }
//     ]
//   },
//   3: {
//     id: 3,
//     name: "Chloe Vibes",
//     avatar: "🎧",
//     status: "Last seen 2 hours ago",
//     online: false,
//     unread: 1,
//     time: "Yesterday",
//     preview: "Check out this new reel edit ✨",
//     messages: [
//       { type: "photo", url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600", sender: "Chloe", time: "Yesterday", incoming: true },
//       { sender: "Chloe", text: "Check out this new spatial render I made!", time: "Yesterday", incoming: true }
//     ]
//   },
//   4: {
//     id: 4,
//     name: "Alex IRF",
//     avatar: "👾",
//     status: "Online",
//     online: true,
//     unread: 0,
//     time: "Monday",
//     preview: "Squad lobby code is 8080",
//     messages: [
//       { sender: "Alex", text: "Squad lobby code is 8080. Join up!", time: "Monday", incoming: true }
//     ]
//   }
// };

document.addEventListener('DOMContentLoaded',async()=>fetchAndRenderLoginUserProfile())
const API_BASE_URL = 'http://localhost:7777'
let activeContactId = null;
let currentFilter = 'all';
let allContacts = [];
let CurrentLoggedInUser = null

// DOM Elements
const contactsContainer = document.getElementById('contacts-container');
const chatMessagesContainer = document.getElementById('chat-messages-container');
const headerName = document.getElementById('header-name');
const headerStatus = document.getElementById('header-status');
const headerAvatar = document.getElementById('header-avatar');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const contactSearch = document.getElementById('contact-search');
const chatSearch = document.getElementById('chat-search');
const attachToggle = document.getElementById('attach-toggle');
const attachmentMenu = document.getElementById('attachment-menu');
const micBtn = document.getElementById('mic-btn');
const recordingBanner = document.getElementById('recording-banner');
const cancelRec = document.getElementById('cancel-rec');
const mediaModal = document.getElementById('media-modal');
const modalContent = document.getElementById('modal-content');
const closeModal = document.getElementById('close-modal');

//render loggedIn user profile
async function fetchAndRenderLoginUserProfile() {
  try {
    
    const {data} = await axios.get(`${API_BASE_URL}/api/messages/currentUserDetail`, {
      headers: { 'Authorization': `${localStorage.getItem('token')}` }
    })

    const userProfileData = data.data
    renderUserProfile(userProfileData)
  } catch (error) {
     window.alert(error)
        throw Error(error)
  }
}

function renderUserProfile(data){
 const my_profile = document.querySelector(".my-profile")
console.log(data.id,'userid')
 if(my_profile){
  my_profile.innerHTML=''
CurrentLoggedInUser = data.id
  const my_avatar = document.createElement('div')
  my_avatar.classList.add('my-avatar')
  my_avatar.textContent = data.avatar

  const my_name = document.createElement('span')
  my_name.classList.add('my-name')
  my_name.textContent = data.name

  const online_status = document.createElement('span')
  online_status.classList.add('status-dot')
  online_status.classList.add('online')

  my_name.append(online_status)
  my_profile.append(my_avatar)
  my_profile.append(my_name)
 
 }
}

// Render Contacts List
function renderContacts(filter = 'all', searchQuery = '') {
  contactsContainer.innerHTML = '';
  
  allContacts.map(contact => {
    // Apply Filter
    if (filter === 'online' && !contact.online) return;
    if (filter === 'unread' && contact.unread === 0) return;

    // Apply Search
    if (searchQuery && !contact.name.toLowerCase().includes(searchQuery.toLowerCase()) && !contact.preview.toLowerCase().includes(searchQuery.toLowerCase())) {
      return;
    }

    const item = document.createElement('div');
    item.className = `contact-item ${contact.id === activeContactId ? 'active' : ''}`;
    item.onclick = () => selectContact(contact.id);

    item.innerHTML = `
      <div class="contact-avatar-wrap">
        <div class="contact-avatar">${contact.avatar}</div>
        ${contact.online ? '<span class="online-indicator"></span>' : ''}
      </div>
      <div class="contact-info">
        <div class="contact-top-row">
          <span class="contact-name">${contact.name}</span>
          <span class="contact-time">${contact.time}</span>
        </div>
        <div class="contact-bottom-row">
          <span class="contact-preview">${contact.preview}</span>
          ${contact.unread > 0 ? `<span class="unread-badge">${contact.unread}</span>` : ''}
        </div>
      </div>
    `;
    contactsContainer.appendChild(item);
  });
}

// Select Contact & Load Chat
function selectContact(id) {
  activeContactId = id;
  const contact = allContacts.find(contact => contact.id == id);
  contact.unread = 0; // Clear unread count

  headerName.textContent = contact.name;
  headerAvatar.textContent = contact.avatar;
  headerStatus.innerHTML = contact.online 
    ? `<span class="green-dot"></span> Online` 
    : contact.status;

  renderContacts(currentFilter, contactSearch.value);
  renderMessages();
}

// Render Messages for Active Chat
// async function renderMessages(searchQuery = '') {
//  try {
//   chatMessagesContainer.innerHTML = '';
  
//   const {data} = await axios.get(`${API_BASE_URL}/api/messages/${activeContactId}`,{headers: { 'Authorization': `${localStorage.getItem('token')}` }})

//   const messages = data.data.chronologicalMessages

//   messages.forEach(msg => {
//     if (searchQuery && msg.content && !msg.content.toLowerCase().includes(searchQuery.toLowerCase())) return;

//     const row = document.createElement('div');
//     console.log('senderid>>>>',msg.senderId)
//     console.log('receiverid>>>>',activeContactId)
//     const isIncomingMessage = msg.senderId === activeContactId
//     row.className = `message-row ${isIncomingMessage ? 'incoming' : 'outgoing'}`;

//     let contentHTML = '';

//     if (msg.type === 'voice') {
//       contentHTML = `
//         <div class="chat-voice-player">
//           <button class="play-msg-btn">▶</button>
//           <div class="voice-bars">
//             <span class="active"></span><span class="active"></span><span class="active"></span>
//             <span></span><span class="active"></span><span></span><span class="active"></span>
//           </div>
//           <span style="font-size: 0.7rem; color: var(--text-muted);">${msg.duration}</span>
//         </div>
//       `;
//     } else if (msg.type === 'photo') {
//       contentHTML = `
//         <img src="${msg.url}" alt="Attachment" style="max-width: 240px; border-radius: 0.75rem; cursor: pointer;" onclick="openMediaModal('${msg.url}', 'photo')">
//       `;
//     } else {
//       contentHTML = `<p class="msg-text">${msg.content}</p>`;
//     }

// const msgSender = document.getElementById('header-avatar')
// console.log(msgSender)

//     row.innerHTML = `
//       <div class="message-bubble">
//         ${isIncomingMessage && msg.sender ? `<span class="msg-sender">${msg.sender}</span>` : ''}
//         ${contentHTML}
//         <div class="msg-meta">
//           <span>${msg.createdAt}</span>
//           ${!isIncomingMessage ? `<span class="ticks">✓✓</span>` : ''}
//         </div>
//       </div>
//     `;

//     chatMessagesContainer.appendChild(row);
//   });

//   chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
//  } catch (error) {
  
//  }
  
// }

// Send New Message
async function sendMessage() {
  try {
    const text = messageInput.value.trim();

  // filhal sirf text messages k liye neable kiya hai app
  if (!text) return;

 const {data} = await axios.post(`${API_BASE_URL}/api/messages/send/${activeContactId}`,{content:text,messageType:'text',mediaUrl:null},{ headers: { 'Authorization': `${localStorage.getItem('token')}` }})

 const message = [data.data]

  messageInput.value = '';
  renderFetchedMessages(message)
await fetchAndRenderContacts()
  } catch (error) {
    
  }
  
}

sendBtn.onclick = sendMessage;
messageInput.onkeydown = (e) => { if (e.key === 'Enter') sendMessage(); };

// Filter Chips event listeners
document.querySelectorAll('.filter-chips .chip').forEach(chip => {
  chip.onclick = () => {
    document.querySelector('.filter-chips .chip.active').classList.remove('active');
    chip.classList.add('active');
    currentFilter = chip.getAttribute('data-filter');
    renderContacts(currentFilter, contactSearch.value);
  };
});

// Search Contacts
contactSearch.oninput = (e) => {
  renderContacts(currentFilter, e.target.value);
};

// Search Inside Chat
chatSearch.oninput = (e) => {
  renderMessages(e.target.value);
};

// Attachment Menu Toggle
attachToggle.onclick = () => {
  attachmentMenu.style.display = attachmentMenu.style.display === 'flex' ? 'none' : 'flex';
};

// Send Mock Attachments
function sendAttachment(type) {
  attachmentMenu.style.display = 'none';
  const contact = chatData[activeContactId];
  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (type === 'photo') {
    contact.messages.push({
      type: 'photo',
      url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600',
      time: timeStr,
      incoming: false
    });
    contact.preview = '📷 Photo attachment';
  } else if (type === 'audio') {
    contact.messages.push({
      type: 'voice',
      duration: '0:19',
      time: timeStr,
      incoming: false
    });
    contact.preview = '🎵 Voice note (0:19)';
  }

  renderMessages();
}

// Voice Note Simulation
micBtn.onclick = () => {
  recordingBanner.style.display = 'flex';
  let secs = 0;
  const timer = document.getElementById('rec-timer');
  
  window.recInterval = setInterval(() => {
    secs++;
    timer.textContent = `0:${secs < 10 ? '0' : ''}${secs}`;
  }, 1000);
};

cancelRec.onclick = () => {
  clearInterval(window.recInterval);
  recordingBanner.style.display = 'none';
};

// Lightbox Modal Functions
function openMediaModal(url, type) {
  modalContent.innerHTML = `<img src="${url}" alt="Fullscreen preview">`;
  mediaModal.style.display = 'flex';
}

closeModal.onclick = () => { mediaModal.style.display = 'none'; };


// fecthing messages
 
let oldestMessageId = null;
let isLoadingMore = false;
let hasMoreMessages = true;

// 1. Load Initial Chat
async function loadInitialChat(receiverId) {
  oldestMessageId = null;
  hasMoreMessages = true;
  chatMessagesContainer.innerHTML = '';

  const { data } = await axios.get(`${API_BASE_URL}/api/messages/${receiverId}?limit=10`, {
    headers: { 'Authorization': `${localStorage.getItem('token')}` }
  });

  if (data.success && data.data.chronologicalMessages.length > 0) {
    const msgs = data.data.chronologicalMessages;
    oldestMessageId = msgs[0].id;
    hasMoreMessages = data.data.hasMore;
    renderFetchedMessages(msgs, false);
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
  }
}

// 2. Infinite Scroll Up
chatMessagesContainer.addEventListener('scroll', async () => {
  if (chatMessagesContainer.scrollTop === 0 && !isLoadingMore && hasMoreMessages) {
    isLoadingMore = true;
    const previousScrollHeight = chatMessagesContainer.scrollHeight;

    const { data } = await axios.get(`${API_BASE_URL}/api/messages/${activeContactId}?limit=10&beforeId=${oldestMessageId}`, {
      headers: { 'Authorization': `${localStorage.getItem('token')}` }
    });

    if (data.success && data.data.chronologicalMessages.length > 0) {
      const msgs = data.data.chronologicalMessages;
      oldestMessageId = msgs[0].id;
      hasMoreMessages = data.data.hasMore;
      renderFetchedMessages(msgs, true);

      chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight - previousScrollHeight;
    }
    isLoadingMore = false;
  }
});

// 3. Left/Right Alignment Logic
function renderFetchedMessages(messages, prepend = false) {
  const fragment = document.createDocumentFragment();
console.log(messages)
  messages.forEach(msg => {
    console.log('loggedinuser',CurrentLoggedInUser)
    const isOutgoing = msg.senderId === CurrentLoggedInUser; // Right side agar sender == logged-in user
    const row = document.createElement('div');
    row.className = `message-row ${isOutgoing ? 'outgoing' : 'incoming'}`;
    row.innerHTML = `
      <div class="message-bubble">
        <p class="msg-text">${msg.content}</p>
        <div class="msg-meta">
          <span>${new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          ${isOutgoing ? `<span class="ticks">${msg.isRead ? '✓✓' : '✓'}</span>` : ''}
        </div>
      </div>
    `;
    fragment.appendChild(row);
  });

  if (prepend) {
    chatMessagesContainer.prepend(fragment);
  } else {
    chatMessagesContainer.appendChild(fragment);
  }
}

async function fetchAndRenderContacts() {
  try {
    const { data } = await axios.get(`${API_BASE_URL}/api/messages/contacts`, {
      headers: { 'Authorization': `${localStorage.getItem('token')}` }
    });

    if (data.success) {
      allContacts = data.data;
      renderContactsList(allContacts);
    }
  } catch (error) {
     window.alert(error)
        throw Error(error)
  }
}

function renderContactsList(contacts) {
  contactsContainer.innerHTML = '';

  if (contacts.length === 0) {
    contactsContainer.innerHTML = `<p style="padding: 1.5rem; color: var(--text-muted); font-size: 0.85rem;">No contacts found.</p>`;
    return;
  }

  contacts.forEach(contact => {
    const formattedTime = contact.time 
      ? new Date(contact.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
      : '';

    const item = document.createElement('div');
    item.className = `contact-item ${contact.id === activeContactId ? 'active' : ''}`;
    item.onclick = () => openUserChat(contact);

    item.innerHTML = `
      <div class="contact-avatar-wrap">
        <div class="contact-avatar">${contact.avatar}</div>
      </div>
      <div class="contact-info">
        <div class="contact-top-row">
          <span class="contact-name">${contact.name}</span>
          <span class="contact-time">${formattedTime}</span>
        </div>
        <div class="contact-bottom-row">
          <span class="contact-preview">${contact.preview}</span>
          ${contact.unread > 0 ? `<span class="unread-badge">${contact.unread}</span>` : ''}
        </div>
      </div>
    `;
    contactsContainer.appendChild(item);
  });
}

function openUserChat(contact) {
  activeContactId = contact.id;
  contact.unread = 0; // Unread badge hatao

  // Right side header update karo (Filhal simple status text)
  headerName.textContent = contact.name;
  headerAvatar.textContent = contact.avatar;
  headerStatus.textContent = 'LoopChat Squad Member';

  // Sidebar ko re-render karo taaki active highlight update ho
  renderContactsList(allContacts);

  // Aapka banaya hua function call karo jo messages fetch karega
  loadInitialChat(contact.id);
}


contactSearch.oninput = (e) => {
  const query = e.target.value.toLowerCase();
  const filtered = allContacts.filter(c => 
    c.name.toLowerCase().includes(query) || 
    c.preview.toLowerCase().includes(query)
  );
  renderContactsList(filtered);
};

// // Initial Load
// renderContacts();
// renderMessages();

// App start hote hi contacts load karein
fetchAndRenderContacts();
