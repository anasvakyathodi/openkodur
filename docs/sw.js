self.addEventListener('push',event=>{
 let message
 try{message=event.data.json()}catch{}
 event.waitUntil(self.registration.showNotification('OpenKodur',{
  body:message?.body||'OpenKodur · അറിയിപ്പുകൾ',
  icon:new URL('icon192.png',self.registration.scope).href,
  tag:message?.test?'openkodur-test':'openkodur-updates'
 }))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(self.clients.openWindow(new URL('#notices',self.registration.scope).href))
})
