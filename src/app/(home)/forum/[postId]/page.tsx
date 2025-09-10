
'use client';

import { useEffect, useState, useCallback } from 'react';
import { getPostAction, getCommentsAction, addCommentAction } from '@/app/actions';
import type { ForumPost, ForumComment } from '@/lib/forum-db';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Send, ArrowLeft } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

const commentSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty.'),
});

export default function PostPage() {
  const params = useParams();
  const postId = params.postId as string;
  const [post, setPost] = useState<ForumPost | null>(null);
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const form = useForm({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: '' },
  });

  const fetchPostAndComments = useCallback(async () => {
    if (!postId) return;
    setIsLoading(true);
    try {
      const [postRes, commentsRes] = await Promise.all([
          getPostAction(postId),
          getCommentsAction(postId),
      ]);

      if (postRes.success) {
        setPost(postRes.data);
      } else {
          toast({ variant: 'destructive', title: 'Error', description: 'Failed to load the post.'});
      }

      if (commentsRes.success) {
          setComments(commentsRes.data || []);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'An unexpected error occurred while fetching post data.'});
    } finally {
      setIsLoading(false);
    }
  }, [postId, toast]);

  useEffect(() => {
    fetchPostAndComments();
  }, [fetchPostAndComments]);

  const onCommentSubmit = async (values: z.infer<typeof commentSchema>) => {
    if (!user) {
        toast({ variant: 'destructive', title: 'Not logged in', description: 'You must be logged in to comment.'});
        return;
    }

    const res = await addCommentAction(postId, {
        authorId: user.id,
        authorName: user.name || user.companyName,
        content: values.content,
    });

    if (res.success) {
        form.reset();
        fetchPostAndComments(); // Refresh comments
    } else {
        toast({ variant: 'destructive', title: 'Error', description: res.error || 'Failed to post comment.'});
    }
  };

  if (isLoading) {
    return (
        <div className="p-4 md:p-8 space-y-6">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-48 w-full" />
            <Separator />
            <Skeleton className="h-32 w-full" />
        </div>
    );
  }

  if (!post) {
    return <div className="p-8 text-center">Post not found.</div>;
  }

  return (
    <div className="p-4 md:p-8">
      <div className="mb-6">
          <Button asChild variant="outline">
              <Link href="/forum">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Forum
              </Link>
          </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{post.title}</CardTitle>
          <CardDescription>
            Posted by {post.authorName} on {new Date(post.timestamp).toLocaleDateString()}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap">{post.content}</p>
        </CardContent>
      </Card>
      
      <Separator className="my-8" />

      <h2 className="text-xl font-semibold mb-4">Comments</h2>
      <div className="space-y-6">
        {comments.map((comment) => (
          <Card key={comment.commentId} className="bg-muted/50">
            <CardHeader className="p-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8">
                    <AvatarFallback>{comment.authorName.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold text-sm">{comment.authorName}</p>
                    <p className="text-xs text-muted-foreground">{new Date(comment.timestamp).toLocaleString()}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <p>{comment.content}</p>
            </CardContent>
          </Card>
        ))}
         {comments.length === 0 && (
            <p className="text-muted-foreground text-center py-4">No comments yet. Be the first to reply!</p>
        )}
      </div>

      <Separator className="my-8" />
      
      <Card>
        <CardHeader>
            <CardTitle>Leave a Comment</CardTitle>
        </CardHeader>
        <CardContent>
             <Form {...form}>
                <form onSubmit={form.handleSubmit(onCommentSubmit)} className="space-y-4">
                    <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                        <FormItem>
                        <FormControl>
                            <Textarea rows={4} placeholder="Write your comment here..." {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                        Post Comment
                    </Button>
                </form>
            </Form>
        </CardContent>
      </Card>

    </div>
  );
}
