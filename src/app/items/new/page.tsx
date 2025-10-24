import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { UploadCloud } from "lucide-react";

const categories = ['Electronics', 'Sports', 'Music', 'Fashion', 'Home', 'Books', 'Other'];
const conditions = ['New', 'Used - Like New', 'Used - Good', 'Used - Fair'];

export default function NewItemPage() {
    return (
        <div className="container max-w-2xl mx-auto py-12 px-4 md:px-6">
            <div className="space-y-4 mb-8 text-center">
                <h1 className="text-4xl font-bold tracking-tight">List a New Item</h1>
                <p className="text-muted-foreground text-lg">Share something great with the community.</p>
            </div>
            <form className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="name">Item Name</Label>
                    <Input id="name" placeholder="e.g., Vintage Polaroid Camera" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="category">Category</Label>
                        <Select>
                            <SelectTrigger id="category">
                                <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                            <SelectContent>
                                {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="condition">Condition</Label>
                        <Select>
                            <SelectTrigger id="condition">
                                <SelectValue placeholder="Select a condition" />
                            </SelectTrigger>
                            <SelectContent>
                                {conditions.map(con => <SelectItem key={con} value={con}>{con}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label>Item Photos</Label>
                    <div className="flex items-center justify-center w-full">
                        <Label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-accent/50">
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <UploadCloud className="w-8 h-8 mb-4 text-muted-foreground" />
                                <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                                <p className="text-xs text-muted-foreground">PNG, JPG, GIF up to 10MB</p>
                            </div>
                            <Input id="dropzone-file" type="file" className="hidden" multiple />
                        </Label>
                    </div> 
                </div>
                <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" placeholder="Tell everyone about your item. What makes it special?" rows={5} />
                </div>
                <Button type="submit" size="lg" className="w-full">List My Item</Button>
            </form>
        </div>
    );
}
