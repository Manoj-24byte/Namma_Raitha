
'use client';

import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { PlusCircle, Loader2, ThumbsUp } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useLanguage } from '@/context/language-context';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from './ui/skeleton';
import { getPostsAction, addPostAction, togglePostLikeAction } from '@/app/actions';
import type { ForumPost } from '@/lib/forum-db';
import Link from 'next/link';

const postSchema = z.object({
  topic: z.string().min(1, 'Topic is required'),
  title: z.string().min(5, 'Title must be at least 5 characters'),
  content: z.string().min(10, 'Content must be at least 10 characters'),
});

export function ForumClient() {
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLiking, setIsLiking] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { getUiText } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const T = getUiText().forum;

  const fetchPosts = async () => {
    setIsLoading(true);
    const res = await getPostsAction();
    if (res.success && res.data) {
        setPosts(res.data);
    } else {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch posts.' });
    }
    setIsLoading(false);
  }

  useEffect(() => {
    fetchPosts();
  }, []);

  const form = useForm<z.infer<typeof postSchema>>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      topic: '',
      title: '',
      content: '',
    },
  });

  async function onSubmit(values: z.infer<typeof postSchema>) {
    if (!user) {
        toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to create a post.' });
        return;
    }
    
    const res = await addPostAction({
        ...values,
        authorId: user.id,
        authorName: user.name || user.companyName,
    });
    
    if (res.success) {
        toast({ title: 'Post Created', description: 'Your post has been added to the forum.' });
        form.reset();
        setIsDialogOpen(false);
        fetchPosts(); // Refresh posts
    } else {
        toast({ variant: 'destructive', title: 'Error', description: res.error || 'Could not create post. Please try again.' });
    }
  }

  const handleLikeToggle = async (postId: string) => {
    if (!user) {
      toast({ variant: 'destructive', title: 'Not logged in', description: 'You must be logged in to like posts.' });
      return;
    }
    setIsLiking(postId);
    const result = await togglePostLikeAction(postId, user.id);
    if (result.success) {
      fetchPosts(); // Refresh posts to show updated like count
    } else {
      toast({ variant: 'destructive', title: 'Error', description: result.error });
    }
    setIsLiking(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{T.title}</h1>
          <p className="text-muted-foreground">{T.description}</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              {T.createPost}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{T.newPostTitle}</DialogTitle>
              <DialogDescription>{T.newPostDesc}</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="topic"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{T.topic}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={T.selectTopic} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Pest Control">{T.topics.pestControl}</SelectItem>
                          <SelectItem value="Fertilizer Advice">{T.topics.fertilizerAdvice}</SelectItem>
                          <SelectItem value="General Discussion">{T.topics.generalDiscussion}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{T.postTitle}</FormLabel>
                      <FormControl>
                        <Input placeholder={T.titlePlaceholder} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{T.content}</FormLabel>
                      <FormControl>
                        <Textarea placeholder={T.contentPlaceholder} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={form.formState.isSubmitting}>
                   {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                   {T.submitPost}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

        {isLoading ? (
            <div className="grid gap-6">
                {Array.from({length: 3}).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
            </div>
        ) : (
             <div className="grid gap-6">
                {posts.map((post) => (
                <Card key={post.postId}>
                    <CardHeader>
                    <CardTitle>{post.title}</CardTitle>
                    <CardDescription>
                        {T.postedBy(post.authorName, post.topic)} - {new Date(post.timestamp).toLocaleDateString()}
                    </CardDescription>
                    </CardHeader>
                    <CardContent>
                    <p className="line-clamp-3">{post.content}</p>
                    </CardContent>
                    <CardFooter className="flex justify-between">
                    <Button variant="ghost" onClick={() => handleLikeToggle(post.postId)} disabled={isLiking === post.postId}>
                        {isLiking === post.postId ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <ThumbsUp className="mr-2 h-4 w-4" />}
                        {post.likes.length} {T.likes}
                    </Button>
                    <Button asChild>
                        <Link href={`/forum/${post.postId}`}>{T.viewPost}</Link>
                    </Button>
                    </CardFooter>
                </Card>
                ))}
            </div>
        )}

    </div>
  );
}
