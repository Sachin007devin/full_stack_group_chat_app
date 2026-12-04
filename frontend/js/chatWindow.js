const API_BASE_URL = 'http://localhost:7777';
let activeContactId = null;
let currentFilter = 'all';
let allContacts = [];
let CurrentLoggedInUser = null;
let onlineUserIds = [];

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

// 1. Render Logged-In User Profile
async function fetchAndRenderLoginUserProfile() {
  try {
    const { data } = await axios.get(`${API_BASE_URL}/api/messages/currentUserDetail`, {
      headers: { 'Authorization': `${localStorage.getItem('token')}` }
    });

    const userProfileData = data.data;
    renderUserProfile(userProfileData);
  } catch (error) {
    console.error('Error fetching profile:', error);
  }
}

function renderUserProfile(data) {
  const my_profile = document.querySelector(".my-profile");
  if (my_profile) {
    my_profile.innerHTML = '';
    CurrentLoggedInUser = data.id;

    const my_avatar = document.createElement('div');
    my_avatar.classList.add('my-avatar');
    my_avatar.textContent = data.avatar;

    const my_name = document.createElement('span');
    my_name.classList.add('my-name');
    my_name.textContent = data.name;

    const online_status = document.createElement('span');
    online_status.classList.add('status-dot', 'online');

    my_name.append(online_status);
    my_profile.append(my_avatar);
    my_profile.append(my_name);
  }
}

// 2. Send New Message
async function sendMessage() {
  try {
    const text = messageInput.value.trim();
    if (!text || !activeContactId) return;

    const { data } = await axios.post(
      `${API_BASE_URL}/api/messages/send/${activeContactId}`,
      { content: text, messageType: 'text', mediaUrl: null },
      { headers: { 'Authorization': `${localStorage.getItem('token')}` } }
    );

    const message = [data.data];
    messageInput.value = '';
    renderFetchedMessages(message, false);
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
    await fetchAndRenderContacts();
  } catch (error) {
    console.error('Error sending message:', error);
  }
}

sendBtn.onclick = sendMessage;
messageInput.onkeydown = (e) => { if (e.key === 'Enter') sendMessage(); };

// 3. Filter Chips & Sidebar Search (Fixed)
document.querySelectorAll('.filter-chips .chip').forEach(chip => {
  chip.onclick = () => {
    document.querySelector('.filter-chips .chip.active').classList.remove('active');
    chip.classList.add('active');
    currentFilter = chip.getAttribute('data-filter');
    applyContactFilters();
  };
});

contactSearch.oninput = () => {
  applyContactFilters();
};

function applyContactFilters() {
  const query = contactSearch.value.toLowerCase();
  const filtered = allContacts.filter(c => {
    const isOnline = onlineUserIds.includes(c.id);
    if (currentFilter === 'online' && !isOnline) return false;
    if (currentFilter === 'unread' && c.unread === 0) return false;

    return (
      c.name.toLowerCase().includes(query) ||
      c.preview.toLowerCase().includes(query)
    );
  });
  renderContactsList(filtered);
}

// 4. Search Inside Active Chat (Fixed)
chatSearch.oninput = (e) => {
  const query = e.target.value.toLowerCase();
  document.querySelectorAll('#chat-messages-container .message-row').forEach(row => {
    const msgText = row.querySelector('.msg-text')?.textContent.toLowerCase() || '';
    row.style.display = msgText.includes(query) ? 'flex' : 'none';
  });
};

// 5. Attachment Menu & Mic UI Controls
attachToggle.onclick = () => {
  attachmentMenu.style.display = attachmentMenu.style.display === 'flex' ? 'none' : 'flex';
};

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

function openMediaModal(url) {
  modalContent.innerHTML = `<img src="${url}" alt="Fullscreen preview">`;
  mediaModal.style.display = 'flex';
}

closeModal.onclick = () => { mediaModal.style.display = 'none'; };

// 6. Fetching Messages & Infinite Scroll
let oldestMessageId = null;
let isLoadingMore = false;
let hasMoreMessages = true;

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

// 7. Render Messages (Left/Right Alignment + Media Support)
function renderFetchedMessages(messages, prepend = false) {
  const fragment = document.createDocumentFragment();

  messages.forEach(msg => {
    const isOutgoing = msg.senderId === CurrentLoggedInUser;
    const row = document.createElement('div');
    row.className = `message-row ${isOutgoing ? 'outgoing' : 'incoming'}`;

    let contentHTML = '';
    if (msg.messageType === 'photo' && msg.mediaUrl) {
      contentHTML = `<img src="${msg.mediaUrl}" alt="Attachment" style="max-width: 240px; border-radius: 0.75rem; cursor: pointer;" onclick="openMediaModal('${msg.mediaUrl}')">`;
    } else if (msg.messageType === 'audio' && msg.mediaUrl) {
      contentHTML = `<audio controls src="${msg.mediaUrl}" style="max-width: 220px;"></audio>`;
    } else {
      contentHTML = `<p class="msg-text">${msg.content || ''}</p>`;
    }

    row.innerHTML = `
      <div class="message-bubble">
        ${contentHTML}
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

// 8. Fetch & Render Contacts with Online Status
async function fetchAndRenderContacts() {
  try {
    const { data } = await axios.get(`${API_BASE_URL}/api/messages/contacts`, {
      headers: { 'Authorization': `${localStorage.getItem('token')}` }
    });

    if (data.success) {
      allContacts = data.data;
      applyContactFilters();
    }
  } catch (error) {
    console.error('Error fetching contacts:', error);
  }
}

function renderContactsList(contacts) {
  contactsContainer.innerHTML = '';

  if (contacts.length === 0) {
    contactsContainer.innerHTML = `<p style="padding: 1.5rem; color: var(--text-muted); font-size: 0.85rem;">No contacts found.</p>`;
    return;
  }

  contacts.forEach(contact => {
    const isOnline = onlineUserIds.includes(contact.id);
    const formattedTime = contact.time
      ? new Date(contact.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '';

    const item = document.createElement('div');
    item.className = `contact-item ${contact.id === activeContactId ? 'active' : ''}`;
    item.onclick = () => openUserChat(contact);

    item.innerHTML = `
      <div class="contact-avatar-wrap">
        <div class="contact-avatar">${contact.avatar}</div>
        ${isOnline ? '<span class="online-indicator"></span>' : ''}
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
  contact.unread = 0;

  const isOnline = onlineUserIds.includes(contact.id);
  headerName.textContent = contact.name;
  headerAvatar.textContent = contact.avatar;
  headerStatus.innerHTML = isOnline
    ? `<span class="green-dot"></span> Online`
    : 'Offline';

  applyContactFilters();
  loadInitialChat(contact.id);
}

// 9. Native WebSocket Connection (Same Handshake as Before)
let socket = null;
let typingTimeout = null;

function connectSocketIO() {
  try {
    
  
  const token = localStorage.getItem('token');
  if (!token) return;

  socket = io(API_BASE_URL, {
    auth: { token }
  });

  socket.on('connect', () => {
    console.log('Connected to Socket.io Server ⚡ | ID:', socket.id);
  });

  // 1. Incoming New Message
  socket.on('new_message', async (newMessage) => {
    try {
       if (activeContactId && newMessage.senderId == activeContactId) {
      renderFetchedMessages([newMessage], false);
      chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
    }

    await fetchAndRenderContacts();
    } catch (error) {
      window.alert(error.message)
     throw error(error)
    }
   
  });

  // 2. Online / Offline Users List
  socket.on('online_users', (ids) => {
    onlineUserIds = ids.map(id => parseInt(id, 10));
    applyContactFilters();

    if (activeContactId) {
      const isOnline = onlineUserIds.includes(activeContactId);
      headerStatus.innerHTML = isOnline
        ? `<span class="green-dot"></span> Online`
        : 'Offline';
    }
  });

  // 3. Live Typing Indicator
  socket.on('user_typing', ({ senderId }) => {
    if (activeContactId && senderId == activeContactId) {
      headerStatus.innerHTML = `<span style="color: var(--lime-accent);">typing...</span>`;
      clearTimeout(typingTimeout);
      typingTimeout = setTimeout(() => {
        const isOnline = onlineUserIds.includes(activeContactId);
        headerStatus.innerHTML = isOnline
          ? `<span class="green-dot"></span> Online`
          : 'Offline';
      }, 1500);
    }
  });

  socket.on('connect_error', (err) => {
    console.error('Socket.io Connection Error:', err.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket.io Disconnected:', reason);
  });
  } catch (error) {
    window.alert(error.message)
    throw error(error)
  }
}

messageInput.addEventListener('input', () => {
  if (socket && activeContactId) {
    socket.emit('typing', { receiverId: activeContactId });
  }
});


// 10. Clean App Startup
document.addEventListener('DOMContentLoaded', async () => {
  await fetchAndRenderLoginUserProfile();
  await fetchAndRenderContacts();
  connectSocketIO();
});