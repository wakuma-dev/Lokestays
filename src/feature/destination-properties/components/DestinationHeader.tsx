interface DestinationHeaderProps {
    destination: string;
}
export default function DestinationHeader({destination}: DestinationHeaderProps){
    return(
        <div className="flex items-center justify-between w-full">
            <span className="truncate text-[20px] leading-[24px]
             text-[#222222] font-semibold tracking-tight">Homes in {destination}</span>
            <p className="shrink-0 text-[14px] leading-[18px] font-medium text-[#222222]">Prices include all fees</p>
        </div>
    )
}