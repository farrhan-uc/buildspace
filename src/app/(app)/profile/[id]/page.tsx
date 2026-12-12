import { BuilderProfile } from '@/components/community/profile';
export default function Page({params}:{params:{id:string}}){return <BuilderProfile id={params.id}/>;}
