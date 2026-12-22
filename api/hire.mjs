export default function hire(req,res){
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  const phone=process.env.FLIGHT_WHATSAPP?.trim()
  let location='https://www.instagram.com/swe_adarsh_nule/'
  if(/^[1-9][0-9]{7,14}$/.test(phone||'')){
    const chat=new URL('https://wa.me/'+phone)
    chat.searchParams.set('text','Hi Adarsh, I saw your 3D flight booking reel and would like to discuss a development project.')
    location=chat.href
  }
  res.writeHead(302,{Location:location})
  res.end()
}
