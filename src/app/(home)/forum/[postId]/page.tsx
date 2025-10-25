
'use client';

import { useEffect, useState, useCallback, use } from 'react';
import { getPostAction, getCommentsAction, addCommentAction, updatePostAction, deletePostAction } from '@/app/actions';
import type { ForumPost, ForumComment } from '@/lib/forum-db';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from '@/components/ui/form';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Send, ArrowLeft, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

const commentSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty.'),
});

const editPostSchema = z.object({
    title: z.string().min(5, 'Title must be at least 5 characters.'),
    content: z.string().min(10, 'Content must be at least 10 characters.'),
});

export default function PostPage() {
  const params = use(useParams());
  const router = useRouter();
  const postId = params.postId as string;
  const [post, setPost] = useState<ForumPost | null>(null);
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const commentForm = useForm({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: '' },
  });
  
  const editPostForm = useForm<z.infer<typeof editPostSchema>>({
    resolver: zodResolver(editPostSchema),
  });

  const fetchPostAndComments = useCallback(async () => {
    if (!postId) return;
    setIsLoading(true);
    try {
      const [postRes, commentsRes] = await Promise.all([
          getPostAction(postId),
          getCommentsAction(postId),
      ]);

      if (postRes.success && postRes.data) {
        setPost(postRes.data);
        editPostForm.reset({
            title: postRes.data.title,
            content: postRes.data.content,
        });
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
  }, [postId, toast, editPostForm]);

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
        commentForm.reset();
        fetchPostAndComments(); // Refresh comments
    } else {
        toast({ variant: 'destructive', title: 'Error', description: res.error || 'Failed to post comment.'});
    }
  };

  const onEditPostSubmit = async (values: z.infer<typeof editPostSchema>) => {
      const res = await updatePostAction(postId, values);
      if (res.success) {
          toast({ title: 'Post Updated', description: 'Your post has been successfully updated.'});
          setIsEditDialogOpen(false);
          fetchPostAndComments(); // Refresh post and comments
      } else {
          toast({ variant: 'destructive', title: 'Error', description: res.error || 'Failed to update post.'});
      }
  };

  const onDeletePost = async () => {
      setIsDeleting(true);
      const res = await deletePostAction(postId);
      if (res.success) {
          toast({ title: 'Post Deleted', description: 'Your post has been removed.'});
          router.push('/forum');
      } else {
          toast({ variant: 'destructive', title: 'Error', description: res.error || 'Failed to delete post.'});
          setIsDeleting(false);
          setIsDeleteDialogOpen(false);
      }
  }

  const isAuthor = user?.id === post?.authorId;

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
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-2xl">{post.title}</CardTitle>
                <CardDescription>
                    Posted by {post.authorName} on {new Date(post.timestamp).toLocaleDateString()}
                </CardDescription>
              </div>
              {isAuthor && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <MoreVertical className="h-5 w-5" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit Post
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setIsDeleteDialogOpen(true)} className="text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Post
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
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
             <Form {...commentForm}>
                <form onSubmit={commentForm.handleSubmit(onCommentSubmit)} className="space-y-4">
                    <FormField
                    control={commentForm.control}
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
                    <Button type="submit" disabled={commentForm.formState.isSubmitting}>
                        {commentForm.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                        Post Comment
                    </Button>
                </form>
            </Form>
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
       <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete your post and all its comments.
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
