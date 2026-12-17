self.addEventListener('push',event=>{
 const {body,id,private:restricted}=event.data.json()
 event.waitUntil(self.registration.showNotification('Azat Coding',{
  body,icon:'/azat-192.png',tag:id,data:{id,restricted}
 }))
})
self.addEventListener('notificationclick',event=>{
 const {id,restricted}=event.notification.data
 event.notification.close()
 event.waitUntil(self.clients.openWindow((restricted?'/admin-private':'/admin-tasks')+'?task='+encodeURIComponent(id)))
})
