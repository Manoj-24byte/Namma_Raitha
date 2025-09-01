
'use client';

import { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { PlusCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useLanguage } from '@/context/language-context';

// Mock data for forum posts
const mockPosts = [
  {
    postId: '1',
    authorName: 'Ramesh',
    topic: 'Pest Control',
    title: 'How to deal with whiteflies?',
    content: 'My tomato plants are infested with whiteflies. Any organic solutions?',
    timestamp: new Date(),
    likes: [],
  },
  {
    postId: '2',
    authorName: 'Sita',
    topic: 'Fertilizer Advice',
    title: 'Best fertilizer for maize?',
    content: 'Looking for advice on the best NPK ratio for maize during the flowering stage.',
    timestamp: new Date(Date.now() - 86400000), // 1 day ago
    likes: ['uid1', 'uid2'],
  },
];

const postSchema = z.object({
  topic: z.string().min(1, 'Topic is required'),
  title: z.string().min(5, 'Title must be at least 5 characters'),
  content: z.string().min(10, 'Content must be at least 10 characters'),
});

export function ForumClient() {
  const [posts, setPosts] = useState(mockPosts);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { getUiText } = useLanguage();
  const T = getUiText().forum;

  const form = useForm<z.infer<typeof postSchema>>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      topic: '',
      title: '',
      content: '',
    },
  });

  function onSubmit(values: z.infer<typeof postSchema>) {
    console.log(values);
    // Here you would typically call a server action to create the post
    // For now, we'll just add it to our mock data
    const newPost = {
      ...values,
      postId: String(Date.now()),
      authorName: 'Current User', // Replace with actual user name
      timestamp: new Date(),
      likes: [],
    };
    setPosts([newPost, ...posts]);
    form.reset();
    setIsDialogOpen(false);
  }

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
                <Button type="submit">{T.submitPost}</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6">
        {posts.map((post) => (
          <Card key={post.postId}>
            <CardHeader>
              <CardTitle>{post.title}</CardTitle>
              <CardDescription>
                {T.postedBy(post.authorName, post.topic)} - {post.timestamp.toLocaleDateString()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="line-clamp-3">{post.content}</p>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="ghost">{post.likes.length} {T.likes}</Button>
              <Button>{T.viewPost}</Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
