self.addEventListener('push',event=>{
  event.waitUntil(self.registration.showNotification('Mongolian Cashmere',{
    body:'Шинэ мэдэгдэл ирлээ. Аппаа нээж уншина уу.',
    tag:'mc-inbox',renotify:true
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const app=clients.find(c=>new URL(c.url).pathname==='/');
    if(!app)return self.clients.openWindow('/#inbox');
    await app.focus();
    app.postMessage('inbox');
  })());
});
