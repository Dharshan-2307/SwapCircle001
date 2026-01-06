
'use client';

import { Trade } from "@/lib/types";
import Image from "next/image";
import { ArrowRightLeft } from "lucide-react";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";

type TradeCardProps = {
    trade: Trade;
    currentUserId: string;
    onSelect: () => void;
    isSelected: boolean;
};

const TradeCard = ({ trade, currentUserId, onSelect, isSelected }: TradeCardProps) => {
    const isProposer = trade.proposerId === currentUserId;
    const otherUserUsername = isProposer ? trade.receiverUsername : trade.proposerUsername;
    const itemOffered = isProposer ? trade.proposerItemName : trade.receiverItemName;
    const itemRequested = isProposer ? trade.receiverItemName : trade.proposerItemName;
    const itemOfferedImage = trade.proposerItem?.thumbnailUrl || trade.proposerItem?.imageUrl || '';
    const itemRequestedImage = trade.receiverItem?.thumbnailUrl || trade.receiverItem?.imageUrl || '';

    const getStatusBadgeVariant = (status: Trade['status']) => {
        switch (status) {
            case 'invited':
            case 'pending-confirmation':
                return 'secondary';
            case 'active':
            case 'on-loan':
            case 'return-pending':
                return 'default';
            case 'completed':
                 return 'default';
            case 'rejected':
            case 'cancelled':
                return 'destructive';
            default:
                return 'outline';
        }
    }


    return (
        <div 
            className={cn(
                "p-3 border-b cursor-pointer hover:bg-accent",
                isSelected ? "bg-accent" : ""
            )} 
            onClick={onSelect}
        >
            <div className="flex justify-between items-center">
                <p className="font-semibold text-sm">{otherUserUsername}</p>
                <Badge variant={getStatusBadgeVariant(trade.status)} className="capitalize text-xs">{trade.status.replace('-', ' ')}</Badge>
            </div>
            <p className="text-sm text-muted-foreground truncate">{isProposer ? `You offered: ${itemOffered}` : `${otherUserUsername} offered: ${itemOffered}`}</p>
            <div className="flex items-center gap-2 mt-2">
                <Image src={itemRequestedImage} alt={itemRequested} width={40} height={40} className="rounded-md object-cover bg-muted" />
                <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
                <Image src={itemOfferedImage} alt={itemOffered} width={40} height={40} className="rounded-md object-cover bg-muted" />
            </div>
        </div>
    );
}

export default TradeCard;
