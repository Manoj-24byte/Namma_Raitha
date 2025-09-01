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
  const T = getUiText();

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
          <h1 className="text-3xl font-bold">Community Forum</h1>
          <p className="text-muted-foreground">Ask questions and share your knowledge with fellow farmers.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Create Post
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create a New Forum Post</DialogTitle>
              <DialogDescription>Share your thoughts with the community.</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="topic"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Topic</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a topic" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Pest Control">Pest Control</SelectItem>
                          <SelectItem value="Fertilizer Advice">Fertilizer Advice</SelectItem>
                          <SelectItem value="General Discussion">General Discussion</SelectItem>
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
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter a descriptive title" {...field} />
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
                      <FormLabel>Content</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Describe your question or share your experience in detail." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit">Submit Post</Button>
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
                Posted by {post.authorName} in <span className="text-primary">{post.topic}</span> - {post.timestamp.toLocaleDateString()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="line-clamp-3">{post.content}</p>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="ghost">{post.likes.length} Likes</Button>
              <Button>View Post & Comments</Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
