import { PostDetail } from '@/components/community/post-detail';
export default function FeedPostPage({params}:{params:{postId:string}}){return <PostDetail id={params.postId}/>;}
