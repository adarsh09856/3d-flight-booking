export default function hire(req,res){
  res.setHeader('Cache-Control','no-store')
  res.writeHead(302,{Location:'mailto:support@kodewaves.in'})
  res.end()
}
