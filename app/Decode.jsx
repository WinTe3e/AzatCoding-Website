export default function Decode({children}){
 return <span className="decode">{[...children].map((letter,index)=>
  /[\p{L}\p{N}]/u.test(letter)
   ? <span key={index} style={{'--index':index}}>{letter}<span aria-hidden="true" data-code={"01/+AZ"[index%6]}/></span>
   : letter
 )}</span>
}
