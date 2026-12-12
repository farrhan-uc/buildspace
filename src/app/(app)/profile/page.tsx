import { BuilderProfile } from '@/components/community/profile';
import { getToolDestination } from '@/lib/tool-return';
export default function Page({searchParams}:{searchParams:{next?:string;compose?:string}}){
  const next=getToolDestination(searchParams.next);
  return <BuilderProfile next={next==='/feed'&&searchParams.compose==='1'?'/feed#create-post':next}/>;
}
