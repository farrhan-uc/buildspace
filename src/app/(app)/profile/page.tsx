import { BuilderProfile } from '@/components/community/profile';
import { getToolDestination } from '@/lib/tool-return';
export default function Page({searchParams}:{searchParams:{next?:string}}){
  return <BuilderProfile next={getToolDestination(searchParams.next)}/>;
}
