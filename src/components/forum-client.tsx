
'use client';

import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { PlusCircle, Loader2, ThumbsUp, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from './ui/dialog';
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
import { getPostsAction, addPostAction, togglePostLikeAction, updatePostAction, deletePostAction } from '@/app/actions';
import type { ForumPost } from '@/lib/forum-db';
import Link from 'next/link';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';


const postSchema = z.object({
  topic: z.string().min(1, 'Topic is required'),
  title: z.string().min(5, 'Title must be at least 5 characters'),
  content: z.string().min(10, 'Content must be at least 10 characters'),
});

const editPostSchema = z.object({
    title: z.string().min(5, 'Title must be at least 5 characters.'),
    content: z.string().min(10, 'Content must be at least 10 characters.'),
});


export function ForumClient() {
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLiking, setIsLiking] = useState<string | null>(null);
  
  // State for dialogs
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // State to hold the post being acted upon
  const [postToEdit, setPostToEdit] = useState<ForumPost | null>(null);
  const [postToDelete, setPostToDelete] = useState<ForumPost | null>(null);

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

  const createPostForm = useForm<z.infer<typeof postSchema>>({
    resolver: zodResolver(postSchema),
    defaultValues: { topic: '', title: '', content: '' },
  });

  const editPostForm = useForm<z.infer<typeof editPostSchema>>({
    resolver: zodResolver(editPostSchema),
  });

  const onAddPostSubmit = async (values: z.infer<typeof postSchema>) => {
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
        createPostForm.reset();
        setIsCreateDialogOpen(false);
        fetchPosts();
    } else {
        toast({ variant: 'destructive', title: 'Error', description: res.error || 'Could not create post. Please try again.' });
    }
  }

  const onEditPostSubmit = async (values: z.infer<typeof editPostSchema>) => {
      if (!postToEdit) return;
      const res = await updatePostAction(postToEdit.postId, values);
      if (res.success) {
          toast({ title: 'Post Updated', description: 'Your post has been successfully updated.'});
          setIsEditDialogOpen(false);
          setPostToEdit(null);
          fetchPosts();
      } else {
          toast({ variant: 'destructive', title: 'Error', description: res.error || 'Failed to update post.'});
      }
  };

  const onDeletePost = async () => {
      if (!postToDelete) return;
      setIsDeleting(true);
      const res = await deletePostAction(postToDelete.postId);
      if (res.success) {
          toast({ title: 'Post Deleted', description: 'Your post has been removed.'});
          fetchPosts();
      } else {
          toast({ variant: 'destructive', title: 'Error', description: res.error || 'Failed to delete post.'});
      }
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
      setPostToDelete(null);
  }

  const handleLikeToggle = async (postId: string) => {
    if (!user) {
      toast({ variant: 'destructive', title: 'Not logged in', description: 'You must be logged in to like posts.' });
      return;
    }
    setIsLiking(postId);
    const result = await togglePostLikeAction(postId, user.id);
    if (result.success) {
      fetchPosts();
    } else {
      toast({ variant: 'destructive', title: 'Error', description: result.error });
    }
    setIsLiking(null);
  };
  
  const openEditDialog = (post: ForumPost) => {
    setPostToEdit(post);
    editPostForm.reset({ title: post.title, content: post.content });
    setIsEditDialogOpen(true);
  }

  const openDeleteDialog = (post: ForumPost) => {
      setPostToDelete(post);
      setIsDeleteDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{T.title}</h1>
          <p className="text-muted-foreground">{T.description}</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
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
            <Form {...createPostForm}>
              <form onSubmit={createPostForm.handleSubmit(onAddPostSubmit)} className="space-y-4">
                <FormField
                  control={createPostForm.control}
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
                  control={createPostForm.control}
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
                  control={createPostForm.control}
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
                <Button type="submit" disabled={createPostForm.formState.isSubmitting}>
                   {createPostForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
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
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle>{post.title}</CardTitle>
                                <CardDescription>
                                    {T.postedBy(post.authorName, post.topic)} - {new Date(post.timestamp).toLocaleDateString()}
                                </CardDescription>
                            </div>
                             {user?.id === post.authorId && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon">
                                            <MoreVertical className="h-5 w-5" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => openEditDialog(post)}>
                                            <Pencil className="mr-2 h-4 w-4" />
                                            Edit Post
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => openDeleteDialog(post)} className="text-destructive">
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            Delete Post
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                        </div>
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

      {/* Delete Confirmation Dialog */}
       <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete your post.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={onDeletePost} disabled={isDeleting}>
                        {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Delete
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        {/* Edit Post Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Post</DialogTitle>
                    <DialogDescription>Make changes to your post here. Click save when you're done.</DialogDescription>
                </DialogHeader>
                <Form {...editPostForm}>
                    <form onSubmit={editPostForm.handleSubmit(onEditPostSubmit)} className="space-y-4 py-4">
                        <FormField
                            control={editPostForm.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Title</FormLabel>
                                    <FormControl>
                                        <Input {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={editPostForm.control}
                            name="content"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Content</FormLabel>
                                    <FormControl>
                                        <Textarea {...field} rows={6} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <DialogFooter>
                            <Button type="button" variant="ghost" onClick={() => setIsEditDialogOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={editPostForm.formState.isSubmitting}>
                                {editPostForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save Changes
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    </div>
  );
}
